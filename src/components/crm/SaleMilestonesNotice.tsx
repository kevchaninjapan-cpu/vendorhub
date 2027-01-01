import Link from "next/link";
import { getSales } from "@/lib/crm/sale-progress-server";
import { attentionAcross, nzToday } from "@/lib/crm/sale-progress";

const STYLE = { urgent: "bg-red-100 text-red-800", high: "bg-orange-100 text-orange-900", medium: "bg-amber-100 text-amber-900" } as const;
const LABEL = { urgent: "Urgent", high: "High", medium: "Medium" } as const;
const SHOWN = 3;

// Urgent and high sale dates, shown above Recommended actions. Sold listings are included, because a sale still
// has dates to meet until settlement is recorded. Server component. It shows nothing when there is nothing to say,
// and it never breaks the page.
export default async function SaleMilestonesNotice() {
  let res: Awaited<ReturnType<typeof getSales>>;
  try {
    res = await getSales();
  } catch (e) {
    const digest = (e as { digest?: unknown } | null)?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw e; // a sign-in redirect is not a failure
    console.error("[sales] notice failed:", e);
    return null;
  }
  if (res.failed || res.data.sales.length === 0) return null;

  const items = attentionAcross(res.data.sales, res.data.today || nzToday()).filter((x) => x.item.severity !== "medium");
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="sale-dates-heading" className="space-y-2 rounded-2xl bg-sunday-butter p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="sale-dates-heading" className="text-lg font-bold">
          Your sale
        </h2>
        <Link href="/account/sales" className="text-sm font-bold text-sunday-purple hover:underline">
          Open sale progress
        </Link>
      </div>
      <ul className="space-y-2">
        {items.slice(0, SHOWN).map(({ sale, item }) => (
          <li key={`${sale.offer_id}:${item.key}`}>
            <Link href={`/account/sales/${sale.offer_id}`} className="flex flex-wrap items-center gap-2 rounded-xl bg-white/80 px-4 py-3 text-sm hover:ring-1 hover:ring-sunday-purple">
              <span className={"rounded-full px-2.5 py-0.5 text-xs font-bold " + STYLE[item.severity]}>{LABEL[item.severity]}</span>
              <span className="min-w-0 break-words font-semibold text-slate-900">{item.title}</span>
              <span className="text-xs text-slate-600">{sale.listing_title}</span>
            </Link>
          </li>
        ))}
      </ul>
      {items.length > SHOWN ? <p className="text-xs text-slate-700">and {items.length - SHOWN} more</p> : null}
    </section>
  );
}
