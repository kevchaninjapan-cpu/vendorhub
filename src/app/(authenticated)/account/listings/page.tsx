import Link from "next/link";
import SalePanel from "@/components/sales/SalePanel";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import PageHeader from "@/components/account/PageHeader";
import { card, notice, pillOutline, pillPrimary } from "@/components/account/styles";

type Listing = {
  id: string;
  short_id: string;
  slug: string | null;
  region: string | null;
  suburb: string | null;
  status: "draft" | "pending_review" | "live" | "under_offer" | "sold" | "withdrawn" | "rejected" | "payment_hold";
  pack_tier: "starter" | "pro" | "elite";
  formatted_address: string | null;
  headline: string | null;
  asking_price: number | null;
  ready_to_buy: boolean;
  display_address_masked: boolean | null;
  published_at: string | null;
  rejected_reason: string | null;
  updated_at: string;
};

export const metadata: Metadata = { title: "My listings — VendorHub" };

const toSlug = (s: string) => s.toLowerCase().trim().replace(/\s+/g, "-");

// Listings whose address setting and pin can be changed on the Location page
const LOCATION_EDITABLE: Listing["status"][] = ["pending_review", "live", "under_offer", "payment_hold"];

// Public address of a listing, or null if it doesn't have one yet
function publicPath(l: Listing): string | null {
  if (!l.slug || !l.region || !l.suburb) return null;
  return `/listings/${toSlug(l.region)}/${toSlug(l.suburb)}/${l.slug}`;
}

async function getData(): Promise<Listing[]> {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: () => {},
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const { data } = await supabase
    .from("listings")
    .select(
      "id, short_id, slug, region, suburb, status, pack_tier, formatted_address, headline, " +
        "asking_price, ready_to_buy, display_address_masked, published_at, rejected_reason, updated_at"
    )
    .eq("member_id", user.id)
    .order("updated_at", { ascending: false })
    .returns<Listing[]>();

  return data ?? [];
}

export default async function MyListingsPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  const params = await searchParams;
  const listings = await getData();

  return (
    <>
      <PageHeader
        eyebrow="Selling"
        title="My listings"
        description="Manage your drafts, live listings and offers."
        actions={
          <Link href="/account/listings/new" className={pillPrimary}>
            + New listing
          </Link>
        }
      />

      {params.submitted && (
        <div className={notice.success + " mb-6"}>
          ✓ Listing submitted for review. We&apos;ll usually approve it within one business day.
        </div>
      )}

      {listings.length === 0 ? (
        <EmptyState />
      ) : (
        <ul className="space-y-4">
          {listings.map((l) => {
            const editable = ["draft", "rejected"].includes(l.status);
            const hasStats = ["live", "under_offer", "sold", "withdrawn"].includes(l.status);
            const path = publicPath(l);
            const hidden = l.display_address_masked !== false;
            return (
              <li key={l.id} className={card}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <StatusBadge status={l.status} />
                      <TierBadge tier={l.pack_tier} />
                      {l.ready_to_buy && (
                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-200/70">
                          Ready to buy
                        </span>
                      )}
                      {hidden && (
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 ring-1 ring-inset ring-slate-200">
                          Address hidden
                        </span>
                      )}
                    </div>
                    <h2 className="mt-3 text-lg font-bold">
                      {l.headline ?? l.formatted_address ?? "(untitled draft)"}
                    </h2>
                    {l.formatted_address && l.headline && (
                      <p className="text-sm text-slate-600">{l.formatted_address}</p>
                    )}
                    {l.status === "rejected" && l.rejected_reason && (
                      <p className="mt-2 rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">{l.rejected_reason}</p>
                    )}
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-extrabold tracking-tight text-slate-900">
                      {l.asking_price ? `$${l.asking_price.toLocaleString("en-NZ")}` : "—"}
                    </p>
                    <p className="text-xs text-slate-500">
                      Updated{" "}
                      {new Date(l.updated_at).toLocaleDateString("en-NZ", { timeZone: "Pacific/Auckland" })}
                    </p>
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-200/70 pt-4">
                  {editable ? (
                    <Link href={`/account/listings/${l.id}/edit`} className={pillPrimary}>
                      Edit
                    </Link>
                  ) : path ? (
                    <Link href={path} className={pillOutline}>
                      View listing
                    </Link>
                  ) : null}
                  <Link href={`/account/listings/${l.id}/external-enquiries`} className={pillOutline}>Property email and enquiries</Link>
                  {hasStats && (
                    <Link href={`/account/listings/${l.id}/insights`} className={pillOutline}>
                      Insights
                    </Link>
                  )}
                  {!editable && (
                    <>
                      <Link href={`/account/listings/${l.id}/viewings`} className={pillOutline}>
                        Viewings
                      </Link>
                      <Link href={`/account/listings/${l.id}/documents`} className={pillOutline}>
                        Documents
                      </Link>
                    </>
                  )}
                  {LOCATION_EDITABLE.includes(l.status) && (
                    <Link href={`/account/listings/${l.id}/location`} className={pillOutline}>
                      Location and privacy
                    </Link>
                  )}
                </div>
                {["live", "under_offer"].includes(l.status) && <SalePanel listingId={l.id} />}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

const STATUS: Record<Listing["status"], { label: string; cls: string }> = {
  draft: { label: "Draft", cls: "bg-slate-100 text-slate-700 ring-slate-200" },
  pending_review: { label: "Pending review", cls: "bg-amber-50 text-amber-800 ring-amber-200/70" },
  live: { label: "Live", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200/70" },
  under_offer: { label: "Under offer", cls: "bg-sunday-peach-soft text-slate-800 ring-orange-200/70" },
  sold: { label: "Sold", cls: "bg-blue-50 text-sunday-purple ring-blue-200/70" },
  payment_hold: { label: "Payment needed", cls: "bg-amber-50 text-amber-800 ring-amber-200/70" },
  withdrawn: { label: "Withdrawn", cls: "bg-slate-100 text-slate-600 ring-slate-200" },
  rejected: { label: "Rejected", cls: "bg-red-50 text-red-700 ring-red-200/70" },
};

function StatusBadge({ status }: { status: Listing["status"] }) {
  const s = STATUS[status];
  return <span className={"rounded-full px-2.5 py-1 text-xs font-bold ring-1 ring-inset " + s.cls}>{s.label}</span>;
}

function TierBadge({ tier }: { tier: Listing["pack_tier"] }) {
  return (
    <span className="rounded-full bg-white px-2.5 py-1 text-xs font-bold capitalize text-slate-600 ring-1 ring-inset ring-slate-200">
      {tier} Pack
    </span>
  );
}

function EmptyState() {
  return (
    <div className="rounded-[28px] bg-sunday-peach-soft p-12 text-center">
      <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl shadow-sm">
        🏡
      </div>
      <h2 className="text-xl">No listings yet</h2>
      <p className="mt-2 text-slate-600">Create your first listing in five quick steps.</p>
      <Link href="/account/listings/new" className={pillPrimary + " mt-6"}>
        Create listing
      </Link>
    </div>
  );
}
