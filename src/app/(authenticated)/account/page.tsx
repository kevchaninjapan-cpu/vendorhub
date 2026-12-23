import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@supabase/supabase-js";
import { createClient as supabaseServer } from "@/lib/supabase/server";
import { getUnreadMessageCount } from "@/lib/messages/queries";
import SignOutButton from "@/components/account/SignOutButton";
import PageHeader from "@/components/account/PageHeader";
import { card, notice, pillOutline, pillPrimary, textLink } from "@/components/account/styles";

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
  const [{ data: profileRow }, { data: verRow }, listings, offers, saved, convRes, unread] = await Promise.all([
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
    db
      .from("listing_conversations")
      .select("id", { count: "exact", head: true })
      .or(`buyer_id.eq.${user.id},seller_id.eq.${user.id}`),
    getUnreadMessageCount(),
  ]);

  const profile = profileRow as {
    email: string | null;
    full_name: string | null;
    role: string | null;
    created_at: string | null;
  } | null;
  const verification = verRow as { status: string; decided_at: string | null; created_at: string } | null;
  const conversations = convRes.count ?? 0;
  const isNew = listings === 0 && offers === 0 && saved === 0 && conversations === 0;
  const verStatus = verification?.status ?? "none";
  const firstName = profile?.full_name?.trim().split(/\s+/)[0];

  return (
    <>
      <PageHeader
        eyebrow="My account"
        title={firstName ? `Kia ora, ${firstName}` : "Kia ora"}
        description="Everything for buying and selling with VendorHub, in one place."
      />

      {/* At-a-glance numbers */}
      <section aria-label="Summary" className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Stat href="/account/listings" label="My listings" value={listings} tint="bg-blue-50" />
        <Stat
          href="/account/messages"
          label="Conversations"
          value={conversations}
          tint="bg-sunday-peach-soft"
          note={unread > 0 ? `${unread} new` : undefined}
        />
        <Stat href="/account/saved" label="Saved homes" value={saved} tint="bg-sunday-mint" />
        <Stat href="/account/offers" label="Offers made" value={offers} tint="bg-sunday-butter" />
      </section>

      {isNew ? (
        <section className="mt-6 rounded-2xl bg-sunday-purple p-6 text-white shadow-xl sm:p-8">
          <h2 className="text-2xl">Welcome to VendorHub{firstName ? `, ${firstName}` : ""}</h2>
          <p className="mt-1 text-white/85">Here&apos;s how to get started. Pick whichever fits you.</p>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div className="rounded-2xl bg-white p-5 text-slate-800">
              <h3 className="text-base font-bold text-slate-900">Selling a home</h3>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
                <li>
                  <Link href="/account/listings/new" className={textLink}>
                    Create your listing
                  </Link>
                  . It saves as a draft as you go.
                </li>
                <li>Upload a LIM and record of title to earn the Ready to buy badge.</li>
                <li>Submit it for review. We check it before it goes live.</li>
              </ol>
            </div>
            <div className="rounded-2xl bg-white p-5 text-slate-800">
              <h3 className="text-base font-bold text-slate-900">Buying a home</h3>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm">
                <li>
                  <Link href="/buy" className={textLink}>
                    Browse homes for sale
                  </Link>{" "}
                  and save the ones you like.
                </li>
                <li>
                  <Link href="/account/verify" className={textLink}>
                    Verify your identity
                  </Link>{" "}
                  to make offers and download documents.
                </li>
                <li>
                  Curious what a home is worth?{" "}
                  <Link href="/account/valuation" className={textLink}>
                    Get a free estimate
                  </Link>
                  .
                </li>
              </ol>
            </div>
          </div>
        </section>
      ) : null}

      {/* Identity verification */}
      <div className="mt-6">
        {verStatus === "approved" ? (
          <section className={notice.success}>
            <h2 className="text-base font-bold">✓ Identity verified</h2>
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
                    : "Upload your ID and proof of address to make offers and download property documents. It takes a few minutes."}
                </p>
              </div>
              <Link href="/account/verify" className={pillPrimary}>
                {verStatus === "rejected" ? "Try again" : "Verify now"} →
              </Link>
            </div>
          </section>
        )}
      </div>

      {/* Main actions */}
      <div className="mt-6 grid gap-5 md:grid-cols-2">
        <ActionCard
          title="My listings"
          text={listings === 0 ? "You haven't created a listing yet." : "Manage your drafts, live listings and offers."}
          href={listings === 0 ? "/account/listings/new" : "/account/listings"}
          cta={listings === 0 ? "Create a listing" : "Open my listings"}
          primary
        />
        {listings > 0 ? (
          <ActionCard
            title="Buyer pipeline"
            text="Every buyer who has enquired, booked a viewing or made an offer on your listings."
            href="/account/pipeline"
            cta="Open pipeline"
          />
        ) : null}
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
        <ActionCard
          title="Saved homes"
          text={saved === 0 ? "Homes you save will appear here." : `${saved} saved home${saved === 1 ? "" : "s"}.`}
          href="/account/saved"
          cta="View saved"
        />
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
          {cta} →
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
