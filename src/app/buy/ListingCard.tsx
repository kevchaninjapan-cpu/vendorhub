import Link from "next/link";
import type { SearchListing } from "@/types/marketplace-public";
import { priceLabel, summaryLine, area } from "@/lib/marketplace/format";

type Props = {
  listing: SearchListing;
};

export default function ListingCard(props: Props) {
  const l = props.listing;

  const regionSlug = (l.region || "").toLowerCase();
  const suburbSlug = (l.suburb || "").toLowerCase().replace(/\s+/g, "-");
  const href = "/listings/" + regionSlug + "/" + suburbSlug + "/" + l.slug;

  const price = priceLabel({
    method: l.method_of_sale,
    askingPrice: l.asking_price,
    priceText: l.price_text,
    beoAmount: null,
    tenderCloseAt: null,
  });

  const summary = summaryLine(l.bedrooms, l.bathrooms, l.parking);
  const floorText = l.floor_area_sqm ? " · " + area(l.floor_area_sqm) + " floor" : "";
  const addressText = l.formatted_address || l.street_address || "";

  // Starter is the default pack, so only Pro and Elite get a label
  const showPack = !!l.pack_tier && l.pack_tier !== "starter";

  return (
    <Link
      href={href}
      className="group block rounded-2xl bg-surface p-2.5 shadow-md transition hover:-translate-y-1 hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sunday-purple/30"
    >
      <div className="relative aspect-[3/2] overflow-hidden rounded-xl bg-surface-2">
        {l.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={l.cover_url}
            alt=""
            className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-3xl text-slate-300">
            &#127969;
          </div>
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {showPack ? (
            <span className="rounded-full bg-white/95 px-2.5 py-1 text-xs font-bold capitalize text-sunday-purple shadow-sm">
              {l.pack_tier}
            </span>
          ) : null}
          {l.ready_to_buy ? (
            <span title="Essential property documents prepared and available" className="rounded-full bg-sunday-peach px-2.5 py-1 text-xs font-bold text-sunday-ink shadow-sm">
              Ready to buy
            </span>
          ) : null}
        </div>
      </div>
      <div className="space-y-1 px-2 pb-2 pt-3">
        <p className="text-xl font-extrabold tracking-tight text-slate-900">{price}</p>
        <p className="line-clamp-1 text-sm font-semibold text-slate-700">{addressText}</p>
        <p className="text-sm text-slate-500">
          {summary}
          {floorText}
        </p>
        <p className="pt-1 text-sm font-bold text-sunday-purple opacity-0 transition-opacity group-hover:opacity-100">
          View listing →
        </p>
      </div>
    </Link>
  );
}
