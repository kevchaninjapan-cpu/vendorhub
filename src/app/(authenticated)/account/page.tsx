import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { createClient as supabaseServer } from "@/lib/supabase/server";
import { getUnreadMessageCount } from "@/lib/messages/queries";
import SignOutButton from "@/components/account/SignOutButton";
import PageHeader from "@/components/account/PageHeader";
import { card, notice, pillOutline, pillPrimary, textLink } from "@/components/account/styles";
import { getMyViewings } from "@/lib/viewings/mine";
import { formatNzDate, formatNzTime } from "@/lib/viewings/time";
import type { Negotiation } from "@/components/offers/NegotiationsBoard";
import ActionsSummary from "@/components/crm/ActionsSummary";

export const dynamic = "force-dynamic";

// Server-only lookups. Untyped client because some tables (conversations)
// aren't in the generated Supabase types.
function adminDb() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

async function countWhere(table: string, column: string, value: string): Promise<number> {
  const { count } = await adminDb().from(table).select("id", { count: "exact", head: true }).eq(column, value);
  return count ?? 0;
}

// Offers where it's this person's turn to reply (as buyer or seller). Never breaks the page.
async function offersWaiting(supabase: unknown): Promise<number> {
  try {
    const client = supabase as { rpc: (fn: string) => PromiseLike<{ data: unknown; error: unknown }> };
    const { data, error } = await client.rpc("my_negotiations");
    if (error || !Array.isArray(data)) return 0;
    return (data as Negotiation[]).filter((n) => n.my_turn).length;
  } catch {
    return 0;
  }
}

const nzDate = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleDateString("en-NZ", {
        timeZone: "Pacific/Auckland",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "\u2014";

export default async function MyAccountPage() {
  const supabase = await supabaseServer();
  const {
    data: { user },
    error: userErr,
  } = await supabase.auth.getUser();
  if (userErr || !user) redirect("/signin");

  const db = adminDb();
  const [
    { data: profileRow },
    { data: verRow },
    listings,
    offers,
    saved,
    alerts,
    viewingsEver,
    convRes,
    unread,
    myViewings,
    waiting,
  ] = await Promise.all([
    db.from("profiles").select("id, email, full_name, role, created_at").eq("id", user.id).maybeSingle(),
    db
      .from("verifications")
      .select("status, decided_at, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    countWhere("listings", "member_id", user.id),
    countWhere("offers", "buyer_id", user.id),
    countWhere("saved_listings", "user_id", user.id),
    countWhere("saved_searches", "user_id", user.id),
    countWhere("viewings", "buyer_id", user.id),
    db
      .from("listing_conversations")
      .select("id", { count: "exact", head: true })
      .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`),
    getUnreadMessageCount(),
    getMyViewings(user.id),
    offersWaiting(supabase),
  ]);

  const profile = profileRow as {
    email: string | null;
    full_name: string | null;
    role: string | null;
    created_at: string | null;
  } | null;
  const verification = verRow as { status: string; decided_at: string | null; created_at: string } | null;
  const conversations = convRes.count ?? 0;
  const isSeller = listings > 0;
  const isNew =
    listings === 0 && offers === 0 && saved === 0 && conversations === 0 && alerts === 0 && viewingsEver === 0;
  const verStatus = verification?.status ?? "none";
  const firstName = profile?.full_name?.trim().split(/\s+/)[0];
  const nextViewing = myViewings.upcoming[0];

  return (
    <>
      <PageHeader
        eyebrow="My account"
        title={firstName ? `Kia ora, ${firstName}` : "Kia ora"}
        description={
          isSeller
            ? "Everything for selling and buying with VendorHub, in one place."
            : "Everything for finding and buying a home with VendorHub, in one place."
        }
      />

      {/* At-a-glance numbers */}
      <section aria-label="Summary" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        {isSeller ? (
          <>
            <Stat href="/account/listings" label="My listings" value={listings} tint="bg-blue-50" />
            <Stat
              href="/account/messages"
              label="Conversations"
              value={conversations}
              tint="bg-sunday-peach-soft"
              note={unread > 0 ? `${unread} new` : undefined}
            />
            <Stat href="/account/saved" label="Saved homes" value={saved} tint="bg-sunday-mint" />
            <Stat
              href="/account/offers"
              label="Offers made"
              value={offers}
              tint="bg-sunday-butter"
              note={waiting > 0 ? `${waiting} waiting` : undefined}
            />
          </>
        ) : (
          <>
            <Stat href="/account/saved" label="Saved homes" value={saved} tint="bg-sunday-mint" />
            <Stat href="/account/alerts" label="Alerts" value={alerts} tint="bg-blue-50" />
            <Stat
              href="/account/viewings"
              label="Viewings booked"
              value={myViewings.upcoming.length}
              tint="bg-sunday-peach-soft"
              note={nextViewing ? `Next: ${formatNzDate(nextViewing.start)}` : undefined}
            />
            <Stat
              href="/account/offers"
              label="Offers made"
              value={offers}
              tint="bg-sunday-butter"
              note={waiting > 0 ? `${waiting} waiting` : undefined}
            />
          </>
        )}
      </section>

      {isSeller ? <ActionsSummary skipOffers={waiting > 0} /> : null}

      {/* Offers waiting for a reply */}
      {waiting > 0 ? (
        <section className={notice.warning + " mt-6"}>
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {waiting === 1 ? "An offer is waiting for your reply" : `${waiting} offers are waiting for your reply`}
              </h2>
              <p className="mt-1">Replying quickly keeps the negotiation moving.</p>
            </div>
            <Link href="/account/offers" className={pillPrimary}>
              Open offers {"\u2192"}
            </Link>
          </div>
        </section>
      ) : null}

      {isNew ? (
        <section className="mt-6 rounded-2xl bg-sunday-purple p-6 text-white shadow-xl sm:p-8">
          <h2 className="text-2xl">Welcome to VendorHub{firstName ? `, ${firstName}` : ""}</h2>
          <p className="mt-1 text-white/85">Here&apos;s how to get started. Pick whichever fits you.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-white p-5 text-slate-800">
              <h3 className="text-base font-bold text-slate-900">Buying a home</h3>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
                <li>
                  <Link href="/buy" className={textLink}>
                    Browse homes for sale
                  </Link>{" "}
                  and save the ones you like.
                </li>
                <li>Set up an alert. Search, then choose Get alerts for this search.</li>
                <li>
                  <Link href="/account/verify" className={textLink}>
                    Verify your identity
                  </Link>{" "}
                  to make offers and download documents.
                </li>
                <li>
                  <Link href="/buying/making-an-offer" className={textLink}>
                    Read how making an offer works
                  </Link>
                  .
                </li>
              </ol>
            </div>
            <div className="rounded-2xl bg-white p-5 text-slate-800">
              <h3 className="text-base font-bold text-slate-900">Selling a home</h3>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
                <li>
                  <Link href="/account/valuation" className={textLink}>
                    Get a free estimate
                  </Link>{" "}
                  of what your home is worth.
                </li>
                <li>
                  <Link href="/account/listings/new" className={textLink}>
                    Create your listing
                  </Link>
                  . It saves as a draft as you go.
                </li>
                <li>Prepare your information pack (LIM, title, building report and more) to earn the Ready to buy badge.</li>
                <li>Submit it for review. We check it before it goes live.</li>
              </ol>
            </div>
          </div>
        </section>
      ) : null}

      {/* Next viewing */}
      {nextViewing ? (
        <section className={card + " mt-6"}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-bold tracking-widest text-sunday-purple">YOUR NEXT VIEWING</p>
              <p className="mt-1 text-lg font-bold text-slate-900">{formatNzDate(nextViewing.start)}</p>
              <p className="text-sm font-semibold text-slate-700">
                {formatNzTime(nextViewing.start)} &ndash; {formatNzTime(nextViewing.end)}
              </p>
              <p className="mt-2 font-bold text-slate-900">{nextViewing.title}</p>
              <p className="text-sm text-slate-600">{nextViewing.location}</p>
            </div>
            <Link href="/account/viewings" className={pillOutline}>
              All viewings {"\u2192"}
            </Link>
          </div>
        </section>
      ) : null}

      {/* Buying checklist for people who haven't listed a home */}
      {!isSeller && !isNew ? (
        <BuyingChecklist
          items={[
            { done: saved > 0, label: "Save homes you like", hint: "Press Save this listing on any home.", href: "/buy", cta: "Browse homes" },
            { done: alerts > 0, label: "Set up an alert", hint: "Search, then choose Get alerts for this search.", href: "/buy", cta: "Search homes" },
            {
              done: verStatus === "approved",
              label: "Get verified",
              hint: verStatus === "pending" ? "Your identity check is under review." : "Needed before you can make an offer.",
              href: "/account/verify",
              cta: verStatus === "pending" ? "View status" : "Verify now",
            },
            { done: viewingsEver > 0, label: "Book a viewing", hint: "Choose an open home time on a listing.", href: "/buy", cta: "Find a home" },
            { done: offers > 0, label: "Make an offer", hint: "Read the guide first.", href: "/buying/making-an-offer", cta: "Read the guide" },
          ]}
        />
      ) : null}

      {/* Identity verification */}
      <div className="mt-6">
        {verStatus === "approved" ? (
          <section className={notice.success}>
            <h2 className="text-base font-bold">{"\u2713"} Identity verified</h2>
            <p className="mt-1">
              Verified on {nzDate(verification?.decided_at)}. You can make offers and download property documents.
            </p>
          </section>
        ) : verStatus === "pending" ? (
          <section className={notice.info}>
            <h2 className="text-base font-bold text-slate-900">Identity check under review</h2>
            <p className="mt-1">
              Submitted on {nzDate(verification?.created_at)}. We usually review within one business day and will
              email you.
            </p>
          </section>
        ) : (
          <section className={notice.warning}>
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {verStatus === "rejected" ? "We couldn't verify your identity" : "Verify your identity"}
                </h2>
                <p className="mt-1">
                  {verStatus === "rejected"
                    ? "Your last check wasn't approved. You can submit new documents at any time."
                    : "Verified buyers can make offers and download property documents. It shows owners you're a genuine buyer. It's free, takes a few minutes and is usually approved within one business day."}
                </p>
              </div>
              <Link href="/account/verify" className={pillPrimary}>
                {verStatus === "rejected" ? "Try again" : "Verify now"} {"\u2192"}
              </Link>
            </div>
          </section>
        )}
      </div>

      {/* Main actions */}
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        {isSeller ? (
          <>
            <ActionCard
              title="My listings"
              text="Manage your drafts, live listings and offers."
              href="/account/listings"
              cta="Open my listings"
              primary
            />
            <ActionCard
              title="Buyer pipeline"
              text="Every buyer who has enquired, booked a viewing or made an offer on your listings."
              href="/account/pipeline"
              cta="Open pipeline"
            />
          </>
        ) : (
          <>
            <ActionCard
              title="Saved homes"
              text={saved === 0 ? "Homes you save will appear here." : `${saved} saved home${saved === 1 ? "" : "s"}.`}
              href={saved === 0 ? "/buy" : "/account/saved"}
              cta={saved === 0 ? "Browse homes" : "View saved"}
              primary
            />
            <ActionCard
              title="Alerts"
              text={
                alerts === 0
                  ? "Get an email when a new home matches your search."
                  : `${alerts} alert${alerts === 1 ? "" : "s"}. We email you when a new home matches.`
              }
              href={alerts === 0 ? "/buy" : "/account/alerts"}
              cta={alerts === 0 ? "Search homes" : "Manage alerts"}
            />
          </>
        )}
        <ActionCard
          title="My viewings"
          text={
            myViewings.upcoming.length === 0
              ? "Open homes and private viewings you book will appear here."
              : `${myViewings.upcoming.length} upcoming viewing${myViewings.upcoming.length === 1 ? "" : "s"}.`
          }
          href="/account/viewings"
          cta="View viewings"
        />
        <ActionCard
          title="Messages"
          badge={
            unread > 0 ? (
              <span className="rounded-full bg-sunday-peach px-2.5 py-0.5 text-xs font-bold text-sunday-ink">
                {unread} new
              </span>
            ) : null
          }
          text="Conversations with buyers and sellers, including enquiries and viewing requests."
          href="/account/messages"
          cta="View messages"
        />
        {isSeller ? (
          <>
            <ActionCard
              title="Saved homes"
              text={saved === 0 ? "Homes you save will appear here." : `${saved} saved home${saved === 1 ? "" : "s"}.`}
              href="/account/saved"
              cta="View saved"
            />
            <ActionCard
              title="Alerts"
              text={alerts === 0 ? "Get an email when a new home matches your search." : `${alerts} alert${alerts === 1 ? "" : "s"}.`}
              href={alerts === 0 ? "/buy" : "/account/alerts"}
              cta={alerts === 0 ? "Search homes" : "Manage alerts"}
            />
          </>
        ) : (
          <>
            <ActionCard
              title="Offers"
              text={
                offers === 0
                  ? "Make an offer and keep track of every reply."
                  : `${offers} offer${offers === 1 ? "" : "s"} made. See every reply in one place.`
              }
              href="/account/offers"
              cta="View offers"
            />
            <ActionCard
              title="Selling a home?"
              text="Get a free estimate, then create your listing."
              href="/account/listings/new"
              cta="Create a listing"
            />
          </>
        )}
      </div>

      {/* Profile */}
      <section className={card + " mt-6"}>
        <h2 className="text-lg font-bold">Profile</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Name" value={profile?.full_name ?? "\u2014"} />
          <Field label="Email" value={profile?.email ?? user.email ?? "\u2014"} />
          <Field label="Role" value={<span className="capitalize">{profile?.role ?? "member"}</span>} />
          <Field label="Joined" value={nzDate(profile?.created_at)} />
        </div>
      </section>

      <div className="mt-8">
        <SignOutButton />
      </div>
    </>
  );
}

function Stat({
  href,
  label,
  value,
  tint,
  note,
}: {
  href: string;
  label: string;
  value: number;
  tint: string;
  note?: string;
}) {
  return (
    <Link
      href={href}
      className={
        "rounded-2xl p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sunday-purple/30 " +
        tint
      }
    >
      <p className="text-3xl font-extrabold tracking-tight text-slate-900">{value.toLocaleString("en-NZ")}</p>
      <p className="mt-1 text-sm font-semibold text-slate-700">{label}</p>
      {note ? <p className="mt-0.5 text-xs font-bold text-sunday-purple">{note}</p> : null}
    </Link>
  );
}

function BuyingChecklist({
  items,
}: {
  items: { done: boolean; label: string; hint: string; href: string; cta: string }[];
}) {
  const done = items.filter((i) => i.done).length;
  return (
    <section className={card + " mt-6"} aria-labelledby="checklist-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="checklist-heading" className="text-lg font-bold">
          Your buying checklist
        </h2>
        <p className="text-sm font-semibold text-slate-600">
          {done} of {items.length} done
        </p>
      </div>
      <ul className="mt-4 space-y-2">
        {items.map((i) => (
          <li key={i.label} className="flex items-start gap-3 rounded-xl bg-slate-50 px-4 py-3">
            <span
              aria-hidden="true"
              className={
                "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold " +
                (i.done ? "bg-sunday-purple text-white" : "bg-white text-slate-400 ring-1 ring-inset ring-slate-300")
              }
            >
              {i.done ? "\u2713" : ""}
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-slate-900">
                {i.label}
                <span className="sr-only">{i.done ? " (done)" : " (not done yet)"}</span>
              </p>
              <p className="text-xs text-slate-600">{i.hint}</p>
            </div>
            {!i.done ? (
              <Link href={i.href} className="shrink-0 text-sm font-bold text-sunday-purple hover:underline">
                {i.cta}
              </Link>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}

function ActionCard({
  title,
  badge,
  text,
  href,
  cta,
  primary = false,
}: {
  title: string;
  badge?: React.ReactNode;
  text: string;
  href: string;
  cta: string;
  primary?: boolean;
}) {
  return (
    <section className={card + " flex flex-col"}>
      <h2 className="flex items-center gap-2 text-lg font-bold">
        {title}
        {badge}
      </h2>
      <p className="mt-1 flex-1 text-sm text-slate-600">{text}</p>
      <div className="mt-5">
        <Link href={href} className={primary ? pillPrimary : pillOutline}>
          {cta} {"\u2192"}
        </Link>
      </div>
    </section>
  );
}

function Field({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="rounded-xl bg-slate-50 px-4 py-3">
      <div className="text-xs font-bold uppercase tracking-widest text-slate-500">{label}</div>
      <div className="mt-0.5 font-semibold text-slate-900">{value}</div>
    </div>
  );
}
