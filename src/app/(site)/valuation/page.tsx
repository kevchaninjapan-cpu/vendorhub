import Link from "next/link";
import ValuationSearch from "@/components/valuation/ValuationSearch";

export const metadata = {
  title: "Free property valuation | VendorHub",
  description: "Get a free indicative value estimate for your New Zealand home, based on public rating and sales data.",
};

export default function ValuationPage() {
  return (
    <main className="min-h-screen bg-background">
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-20">
        <div className="mx-auto max-w-xl text-center">
          <p className="text-xs font-bold tracking-widest text-sunday-purple">FREE VALUATION</p>
          <h1 className="mt-3 text-4xl sm:text-5xl">What&apos;s my home worth?</h1>
          <p className="mt-4 text-lg text-slate-600">
            Enter your address to get a free indicative value range in seconds.
          </p>
        </div>

        <div className="mt-10 rounded-[28px] bg-white p-3 shadow-md sm:p-6">
          <ValuationSearch />
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-4 rounded-[28px] bg-sunday-mint p-6 text-center sm:flex-row sm:text-left">
          <div>
            <p className="font-bold text-slate-900">Thinking of selling?</p>
            <p className="mt-1 text-sm text-slate-700">See how much you could keep by selling with VendorHub.</p>
          </div>
          <Link
            href="/pricing#savings"
            className="inline-flex h-11 shrink-0 items-center rounded-full bg-sunday-purple px-6 text-sm font-bold text-white shadow-md transition hover:-translate-y-0.5 hover:bg-blue-700"
          >
            See my savings
          </Link>
        </div>

        <p className="mx-auto mt-10 max-w-md text-center text-xs leading-relaxed text-slate-500">
          This is an indicative estimate, not a registered valuation. Data sourced from the LINZ District
          Valuation Roll (CC BY 4.0), RBNZ housing statistics and Auckland Council rating valuations.
        </p>
      </div>
    </main>
  );
}
