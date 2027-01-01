import Link from "next/link";
import PageHeader from "@/components/account/PageHeader";
import { getSales } from "@/lib/crm/sale-progress-server";
import { SALE_DISCLAIMER, attentionItems, isSettled, journey, nzToday } from "@/lib/crm/sale-progress";
import { formatDateOnly } from "@/lib/viewings/request-schema";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sale progress - VendorHub", robots: { index: false, follow: false } };

export default async function SalesPage() {
  const { data, failed } = await getSales();
  const today = data.today || nzToday();

  return (
    <div className="max-w-4xl space-y-6">
      <PageHeader eyebrow="Selling" title="Sale progress" description="Keep track of conditions, your deposit, the inspection and settlement once you have accepted an offer." />

      {failed ? (
        <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm">
          Your sales could not be loaded. If you have not yet applied the CRM F database script, do that first.
        </p>
      ) : null}

      {!failed && data.sales.length === 0 ? (
        <p className="rounded-2xl bg-sunday-peach-soft p-6 text-sm">
          No accepted offers yet. When you accept an offer, it appears here so you can track the sale.{" "}
          <Link href="/account/offers" className="font-bold text-sunday-purple underline">
            Open offers
          </Link>
        </p>
      ) : null}

      <ul className="space-y-3">
        {data.sales.map((s) => {
          const steps = journey(s);
          const current = steps.find((x) => x.state === "current")?.label ?? "Complete";
          const n = attentionItems(s, today).filter((a) => a.severity !== "medium").length;
          return (
            <li key={s.offer_id}>
              <Link href={`/account/sales/${s.offer_id}`} className="block rounded-2xl bg-surface p-5 shadow-md transition hover:-translate-y-0.5 hover:shadow-lg">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-lg font-bold">{s.listing_title}</p>
                    <p className="text-sm text-slate-600">
                      {s.buyer_name} &middot; NZ${s.amount.toLocaleString("en-NZ")}
                    </p>
                  </div>
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-sunday-purple ring-1 ring-inset ring-blue-200/70">{isSettled(s) ? "Settled" : current}</span>
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  {s.settlement_on ?? s.offer_settlement_date ? `Settlement ${formatDateOnly((s.settlement_on ?? s.offer_settlement_date) as string)}` : "No settlement date yet"}
                  {!s.full ? " \u00b7 Pro and Elite packs track the dates" : !s.tracking ? " \u00b7 Not tracked yet" : ""}
                </p>
                {n > 0 ? <p className="mt-2 text-sm font-bold text-red-700">{n} thing{n === 1 ? "" : "s"} need{n === 1 ? "s" : ""} your attention</p> : null}
              </Link>
            </li>
          );
        })}
      </ul>

      <p className="rounded-2xl bg-sunday-butter p-4 text-sm text-slate-800">{SALE_DISCLAIMER}</p>
    </div>
  );
}
