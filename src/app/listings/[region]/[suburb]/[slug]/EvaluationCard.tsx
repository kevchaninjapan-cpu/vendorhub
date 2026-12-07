import Link from "next/link";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { nzd } from "@/lib/marketplace/format";
import type { PublicListing } from "@/types/marketplace-public";

const card = "rounded-2xl p-6 shadow-md sm:p-8";

export default async function EvaluationCard({
  listing,
}: {
  listing: PublicListing;
}) {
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

  const regionSlug = listing.region?.toLowerCase() ?? "";
  const suburbSlug = listing.suburb?.toLowerCase().replace(/\s+/g, "-") ?? "";
  const listingPath = `/listings/${regionSlug}/${suburbSlug}/${listing.slug}`;

  if (!user) {
    return (
      <section className={card + " bg-surface"}>
        <p className="text-xs font-bold tracking-widest text-sunday-purple">E-VALUATION</p>
        <h2 className="mt-2 text-xl">VendorHub e-valuation</h2>
        <p className="mt-2 text-sm text-slate-600">
          Sign in to see our independent estimate of this property&apos;s value
          using council CV, sales comparables, and regional indices.
        </p>
        <Link
          href={`/signin?next=${encodeURIComponent(listingPath)}`}
          className="mt-4 inline-flex h-10 items-center rounded-full border border-slate-200 bg-white px-5 text-sm font-bold text-slate-900 transition hover:border-sunday-purple hover:text-sunday-purple"
        >
          Sign in to view
        </Link>
      </section>
    );
  }

  if (!listing.valuation_estimate) {
    return (
      <section className={card + " bg-surface"}>
        <p className="text-xs font-bold tracking-widest text-sunday-purple">E-VALUATION</p>
        <h2 className="mt-2 text-xl">VendorHub e-valuation</h2>
        <p className="mt-2 text-sm text-slate-600">
          We don&apos;t yet have an independent estimate for this property.
        </p>
      </section>
    );
  }

  const range =
    listing.valuation_low && listing.valuation_high
      ? `${nzd(listing.valuation_low)} – ${nzd(listing.valuation_high)}`
      : nzd(listing.valuation_estimate);

  const confPct = listing.valuation_confidence
    ? Math.round(listing.valuation_confidence * 100)
    : null;

  return (
    <section className={card + " bg-sunday-mint"}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-widest text-emerald-800">E-VALUATION</p>
          <h2 className="mt-2 text-xl">VendorHub e-valuation</h2>
        </div>
        {confPct != null && (
          <span className="rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-700 shadow-sm">
            Confidence {confPct}%
          </span>
        )}
      </div>
      <p className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900">{range}</p>
      <p className="mt-2 text-sm text-slate-700">
        Independent estimate from council CV, recent comparable sales, and the
        regional index. Not a registered valuation.
      </p>
    </section>
  );
}
