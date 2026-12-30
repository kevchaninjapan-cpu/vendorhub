import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getSuburbSummary, searchListings } from "@/lib/marketplace/queries";
import { nzd } from "@/lib/marketplace/format";
import ListingCard from "../../ListingCard";
import SaveSearchButton from "@/components/alerts/SaveSearchButton";

export const revalidate = 600; // 10 min

type Params = { region: string; suburb: string };

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { suburb } = await params;
  const summary = await getSuburbSummary(suburb);
  if (!summary) return { title: "Suburb — VendorHub" };
  return {
    title: `Property for sale in ${summary.name}, ${summary.region} — VendorHub`,
    description: `Median sale price ${nzd(summary.median_sale_price)}. Browse ${
      summary.live_listings_count
    } active listings in ${summary.name}.`,
  };
}

export default async function SuburbLandingPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { region, suburb } = await params;
  const summary = await getSuburbSummary(suburb);
  if (!summary) notFound();

  const { results } = await searchListings({
    suburb: summary.name,
    sort: "best",
    page: 1,
  });

  const crumb = "transition-colors hover:text-sunday-purple";

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <nav aria-label="Breadcrumb" className="text-sm font-semibold text-slate-500">
        <Link href="/buy" className={crumb}>
          Buy
        </Link>
        <span className="mx-2 text-slate-300">/</span>
        <Link href={`/buy/${region}`} className={crumb}>
          {summary.region}
        </Link>
        <span className="mx-2 text-slate-300">/</span>
        <span className="text-slate-700">{summary.name}</span>
      </nav>

      <header className="mt-4 mb-8 flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-xs font-bold tracking-widest text-sunday-purple">SUBURB GUIDE</p>
          <h1 className="mt-2 text-3xl sm:text-4xl">
            Property for sale in {summary.name}, {summary.region}
          </h1>
        </div>
        <div className="flex gap-3">
          <div className="rounded-2xl bg-surface px-5 py-3 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Median sale</p>
            <p className="text-xl font-extrabold text-slate-900">{nzd(summary.median_sale_price)}</p>
          </div>
          <div className="rounded-2xl bg-surface px-5 py-3 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Active</p>
            <p className="text-xl font-extrabold text-slate-900">{summary.live_listings_count}</p>
          </div>
        </div>
      </header>

      {results.length === 0 ? (
        <div className="rounded-[28px] bg-sunday-peach-soft p-10 text-center">
          <h2 className="text-xl">No homes in {summary.name} yet</h2>
          <p className="mt-2 text-slate-600">Be first to hear when a home is listed here.</p>
          <div className="mt-5 flex justify-center">
            <SaveSearchButton filters={{ suburb: summary.name }} variant="primary" />
          </div>
          <Link
            href={`/buy?suburb=${encodeURIComponent(summary.name)}`}
            className="mt-5 inline-flex h-11 items-center rounded-full border border-slate-200 bg-white px-6 text-sm font-bold text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple"
          >
            See nearby suburbs
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((l) => (
            <ListingCard key={l.id} listing={l} />
          ))}
        </div>
      )}

      <section className="mt-14 rounded-[28px] bg-sunday-mint p-8">
        <h2 className="text-xl">About {summary.name}</h2>
        <p className="mt-2 max-w-3xl text-slate-700">
          {summary.name} is a suburb in the {summary.region} region. VendorHub uses public valuation
          data to calculate the suburb median sale price shown above. Listings are sold privately by
          their owners using the VendorHub toolkit.
        </p>
      </section>
    </main>
  );
}
