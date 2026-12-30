// src/components/listings/SoldListingView.tsx
//
// What buyers see when they open a link to a home that has sold.
// Deliberately minimal: suburb only (never the street address), no price,
// no sale price, and no offer, viewing or enquiry buttons.

import Link from "next/link";
import type { SoldListing } from "@/lib/marketplace/queries";

const toSlug = (s: string) => s.toLowerCase().trim().replace(/\s+/g, "-");

export default function SoldListingView({ listing }: { listing: SoldListing }) {
  const place = [listing.suburb, listing.region].filter(Boolean).join(", ");
  const suburbHref =
    listing.region && listing.suburb ? `/buy/${toSlug(listing.region)}/${toSlug(listing.suburb)}` : "/buy";
  const soldMonth = listing.sold_at
    ? new Date(listing.sold_at).toLocaleDateString("en-NZ", { timeZone: "Pacific/Auckland", month: "long", year: "numeric" })
    : null;
  const facts = [
    listing.bedrooms != null ? `${listing.bedrooms} bed` : null,
    listing.bathrooms != null ? `${listing.bathrooms} bath` : null,
    listing.parking != null ? `${listing.parking} parking` : null,
  ].filter(Boolean).join(" - ");

  return (
    <main className="mx-auto max-w-4xl px-6 py-8">
      <div
        role="status"
        className="rounded-2xl bg-sunday-purple px-6 py-5 text-white shadow-md sm:flex sm:items-center sm:justify-between sm:gap-6"
      >
        <div>
          <p className="text-xs font-bold uppercase tracking-widest opacity-80">Sold</p>
          <p className="mt-1 text-2xl font-extrabold">This home has sold{soldMonth ? ` (${soldMonth})` : ""}</p>
        </div>
        <Link
          href={suburbHref}
          className="mt-4 inline-block rounded-full bg-white px-5 py-2.5 text-sm font-bold text-sunday-purple sm:mt-0"
        >
          Homes for sale{listing.suburb ? ` in ${listing.suburb}` : ""}
        </Link>
      </div>

      <div className="relative mt-6 overflow-hidden rounded-2xl bg-slate-100 shadow-md">
        {listing.cover_url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={listing.cover_url} alt="" className="aspect-[16/9] w-full object-cover opacity-90" />
        ) : (
          <div className="aspect-[16/9] w-full" />
        )}
        <span className="absolute left-4 top-4 rounded-full bg-sunday-purple px-4 py-1.5 text-sm font-extrabold uppercase tracking-widest text-white shadow">
          Sold
        </span>
      </div>

      <header className="mt-6">
        <h1 className="text-3xl sm:text-4xl">{listing.headline ?? (place || "Sold home")}</h1>
        {place && <p className="mt-2 text-slate-600">{place}</p>}
        {facts && <p className="mt-2 font-semibold text-slate-700">{facts}</p>}
      </header>

      <section className="mt-8 rounded-2xl bg-surface p-6 shadow-md sm:p-8">
        <h2 className="text-xl">Thinking of selling nearby?</h2>
        <p className="mt-2 text-slate-700">
          This home was sold privately on VendorHub, with no agent commission. See what your home could be worth.
        </p>
        <div className="mt-4 flex flex-wrap gap-3">
          <Link href="/valuation" className="rounded-full bg-sunday-purple px-5 py-2.5 text-sm font-bold text-white">
            Get a free valuation
          </Link>
          <Link href="/buy" className="rounded-full px-5 py-2.5 text-sm font-bold text-sunday-purple ring-1 ring-inset ring-sunday-purple">
            Browse homes for sale
          </Link>
        </div>
      </section>
    </main>
  );
}