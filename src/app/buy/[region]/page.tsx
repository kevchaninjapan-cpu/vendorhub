import Link from "next/link";
import type { Metadata } from "next";
import { listSuburbs } from "@/lib/marketplace/queries";
import { nzd } from "@/lib/marketplace/format";

export const revalidate = 1800; // 30 min

type Params = { region: string };

const REGION_DISPLAY: Record<string, string> = {
  auckland: "Auckland",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { region } = await params;
  const r = REGION_DISPLAY[region.toLowerCase()] ?? region;
  return {
    title: `Property for sale in ${r} — VendorHub`,
    description: `Browse private-sale listings and suburb guides across ${r}.`,
  };
}

export default async function RegionLandingPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { region } = await params;
  const displayRegion = REGION_DISPLAY[region.toLowerCase()] ?? region;
  const suburbs = await listSuburbs(displayRegion);

  return (
    <main className="mx-auto max-w-7xl px-6 py-10">
      <nav aria-label="Breadcrumb" className="text-sm font-semibold text-slate-500">
        <Link href="/buy" className="transition-colors hover:text-sunday-purple">
          Buy
        </Link>
        <span className="mx-2 text-slate-300">/</span>
        <span className="text-slate-700">{displayRegion}</span>
      </nav>

      <header className="mt-4 mb-8">
        <p className="text-xs font-bold tracking-widest text-sunday-purple">SUBURB GUIDES</p>
        <h1 className="mt-2 text-3xl sm:text-4xl">Property for sale in {displayRegion}</h1>
        <p className="mt-2 text-slate-600">{suburbs.length} suburbs with active median sale data.</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {suburbs.map((s) => (
          <Link
            key={s.id}
            href={`/buy/${region.toLowerCase()}/${s.slug}`}
            className="group rounded-2xl bg-surface p-5 shadow-md transition hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-sunday-purple/30"
          >
            <div className="flex items-start justify-between gap-3">
              <h2 className="text-lg font-bold group-hover:text-sunday-purple">{s.name}</h2>
              <span className="shrink-0 rounded-full bg-blue-50 px-2.5 py-1 text-xs font-bold text-sunday-purple">
                {s.active_listings_count} active
              </span>
            </div>
            <p className="mt-2 text-sm text-slate-600">
              Median <strong className="text-slate-900">{nzd(s.median_sale_price)}</strong>
            </p>
          </Link>
        ))}
      </div>
    </main>
  );
}
