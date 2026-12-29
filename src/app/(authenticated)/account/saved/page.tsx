import Link from "next/link";
import { cleanPriceText } from "@/lib/marketplace/format";
import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseAdmin } from "@/lib/supabase/admin";
import RemoveSavedButton from "@/components/listings/saved/RemoveSavedButton";
import PageHeader from "@/components/account/PageHeader";
import { pillOutline, pillPrimary } from "@/components/account/styles";

export const dynamic = "force-dynamic";
export const metadata = { title: "Saved homes | VendorHub", robots: { index: false, follow: false } };

type ListingRow = {
  id: string;
  slug: string | null;
  region: string | null;
  suburb: string | null;
  headline: string | null;
  formatted_address: string | null;
  display_address_masked: boolean | null;
  status: string;
  asking_price: number | null;
  price_text: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  ready_to_buy: boolean | null;
};

const LIVE = ["live", "under_offer"];
const toSlug = (s: string) => s.toLowerCase().trim().replace(/\s+/g, "-");

function price(l: ListingRow): string {
  if (l.price_text) return cleanPriceText(l.price_text) ?? "Price on enquiry";
  if (l.asking_price) return "$" + Number(l.asking_price).toLocaleString("en-NZ");
  return "Price on enquiry";
}

export default async function SavedListingsPage() {
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { cookies: { getAll: () => cookieStore.getAll(), setAll: () => {} } }
  );
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin?redirect=%2Faccount%2Fsaved");

  const { data: savedRows } = await supabaseAdmin
    .from("saved_listings")
    .select("listing_id, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(200);
  const saved = (savedRows ?? []) as { listing_id: string; created_at: string }[];
  const ids = saved.map((s) => s.listing_id);

  const byId = new Map<string, ListingRow>();
  const covers = new Map<string, string>();

  if (ids.length > 0) {
    const { data: listingRows } = await supabaseAdmin
      .from("listings")
      .select(
        "id, slug, region, suburb, headline, formatted_address, display_address_masked, status, asking_price, price_text, bedrooms, bathrooms, ready_to_buy"
      )
      .in("id", ids);
    for (const l of (listingRows ?? []) as ListingRow[]) byId.set(l.id, l);

    const liveIds = ids.filter((id) => LIVE.includes(byId.get(id)?.status ?? ""));
    if (liveIds.length > 0) {
      const { data: media } = await supabaseAdmin
        .from("listing_media")
        .select("listing_id, public_url")
        .in("listing_id", liveIds)
        .eq("is_cover", true);
      for (const m of (media ?? []) as { listing_id: string; public_url: string | null }[]) {
        if (m.public_url) covers.set(m.listing_id, m.public_url);
      }
    }
  }

  return (
    <div className="max-w-4xl">
      <PageHeader
        eyebrow="Buying"
        title="Saved homes"
        description={saved.length > 0 ? `${saved.length} saved home${saved.length === 1 ? "" : "s"}.` : undefined}
        actions={
          <Link href="/buy" className={pillOutline}>
            Browse homes
          </Link>
        }
      />

      {saved.length === 0 ? (
        <div className="rounded-[28px] bg-sunday-mint p-12 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-2xl text-sunday-purple shadow-sm">
            ♡
          </div>
          <h2 className="text-xl">You haven&apos;t saved any homes yet</h2>
          <p className="mt-2 text-slate-600">
            Tap <span className="font-bold">Save this listing</span> on any home to keep it here.
          </p>
          <Link href="/buy" className={pillPrimary + " mt-6"}>
            Browse homes for sale
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {saved.map((s) => {
            const l = byId.get(s.listing_id);
            const available = l && LIVE.includes(l.status);

            if (!l || !available) {
              return (
                <li
                  key={s.listing_id}
                  className="flex items-center justify-between gap-3 rounded-2xl bg-slate-100 p-5"
                >
                  <div>
                    <p className="font-bold text-slate-700">No longer available</p>
                    <p className="text-sm text-slate-500">This home has been sold or taken off the market.</p>
                  </div>
                  <RemoveSavedButton listingId={s.listing_id} />
                </li>
              );
            }

            const masked = Boolean(l.display_address_masked);
            const title = masked
              ? [l.suburb, l.region].filter(Boolean).join(", ") || "Address on request"
              : l.headline ?? l.formatted_address ?? "Home for sale";
            const sub = masked ? "Address shown on enquiry" : l.headline ? l.formatted_address : null;
            const href =
              l.slug && l.region && l.suburb ? `/listings/${toSlug(l.region)}/${toSlug(l.suburb)}/${l.slug}` : "/buy";
            const cover = covers.get(l.id);

            return (
              <li
                key={s.listing_id}
                className="group flex gap-5 rounded-2xl bg-surface p-3 shadow-md transition hover:shadow-lg"
              >
                <Link
                  href={href}
                  className="block h-28 w-40 shrink-0 overflow-hidden rounded-xl bg-surface-2 sm:h-32 sm:w-48"
                >
                  {cover ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={cover}
                      alt=""
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-2xl text-slate-300">&#127969;</div>
                  )}
                </Link>
                <div className="min-w-0 flex-1 py-1 pr-2">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xl font-extrabold tracking-tight text-slate-900">{price(l)}</p>
                      <Link
                        href={href}
                        className="mt-0.5 block truncate font-bold text-slate-800 transition-colors hover:text-sunday-purple"
                      >
                        {title}
                      </Link>
                      {sub ? <p className="truncate text-sm text-slate-500">{sub}</p> : null}
                    </div>
                    <RemoveSavedButton listingId={l.id} />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                    {l.bedrooms != null ? <span>{l.bedrooms} bed</span> : null}
                    {l.bathrooms != null ? <span>· {l.bathrooms} bath</span> : null}
                    {l.status === "under_offer" ? (
                      <span className="rounded-full bg-sunday-peach-soft px-2.5 py-0.5 text-xs font-bold text-slate-800">
                        Under offer
                      </span>
                    ) : null}
                    {l.ready_to_buy ? (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                        Ready to buy
                      </span>
                    ) : null}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
