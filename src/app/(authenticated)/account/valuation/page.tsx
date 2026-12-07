import "server-only";
import { requireAuth } from "@/lib/guards";
import ValuationSearch from "@/components/valuation/ValuationSearch";
import PageHeader from "@/components/account/PageHeader";
import { card } from "@/components/account/styles";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Property e-valuation | VendorHub",
  description: "Get a free indicative property valuation powered by public data",
};

export default async function ValuationPage() {
  await requireAuth();

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader
        eyebrow="Free estimate"
        title="Property e-valuation"
        description="Get a free indicative estimate powered by LINZ and Auckland Council public data."
      />

      <div className={card + " sm:p-8"}>
        <ValuationSearch />
      </div>

      <div className="rounded-2xl bg-sunday-butter p-6">
        <h2 className="text-base font-bold">About this estimate</h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-700">
          This is an indicative estimate only, not a registered valuation. It must not be relied on for lending,
          insurance or legal purposes. Data sourced from Land Information New Zealand (LINZ) under CC BY 4.0 and
          Auckland Council public rating data. Rating valuations are done for council rating purposes and may differ
          from market sale prices.
        </p>
      </div>
    </div>
  );
}
