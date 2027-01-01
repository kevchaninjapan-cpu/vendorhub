import Link from "next/link";
import { getRecommendations } from "@/lib/crm/recommendations-server";
import { PRIORITY_LABELS, type Priority } from "@/lib/crm/recommendations";
import { card } from "@/components/account/styles";

const STYLE: Partial<Record<Priority, string>> = { urgent: "bg-red-100 text-red-800", high: "bg-orange-100 text-orange-900" };
const SHOWN = 3;

// A short summary of what needs the seller's attention, for the top of the account page.
// It shows only urgent and high items, so it stays worth reading. Server component.
export default async function ActionsSummary({ skipOffers = false }: { skipOffers?: boolean }) {
  let res: Awaited<ReturnType<typeof getRecommendations>>;
  try {
    res = await getRecommendations();
  } catch (e) {
    // Never let this break the account page, but let a sign-in redirect through.
    const digest = (e as { digest?: unknown } | null)?.digest;
    if (typeof digest === "string" && digest.startsWith("NEXT_REDIRECT")) throw e;
    console.error("[account] recommended actions failed:", e);
    return null;
  }
  if (res.listingCount === 0) return null;

  const items = res.visible.filter((r) => (r.priority === "urgent" || r.priority === "high") && !(skipOffers && r.category === "offers"));
  const shown = items.slice(0, SHOWN);

  return (
    <section aria-labelledby="actions-heading" className={card + " mt-6"}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="actions-heading" className="text-lg font-bold">
          Recommended actions
        </h2>
        <Link href="/account/actions" className="text-sm font-bold text-sunday-purple hover:underline">
          See all {"\u2192"}
        </Link>
      </div>

      {res.failed && items.length === 0 ? (
        <p role="status" className="mt-3 text-sm text-slate-700">
          Some suggestions could not be loaded.{" "}
          <Link href="/account/actions" className="font-bold text-sunday-purple hover:underline">
            Open recommended actions
          </Link>{" "}
          to check.
        </p>
      ) : null}

      {items.length === 0 && !res.failed ? <p className="mt-3 text-sm text-slate-600">Nothing needs your attention right now.</p> : null}

      {shown.length > 0 ? (
        <ul className="mt-3 space-y-2">
          {shown.map((r) => (
            <li key={`${r.listingId}:${r.key}`}>
              <Link href={r.href} className="flex flex-wrap items-center gap-2 rounded-xl bg-slate-50 px-4 py-3 text-sm hover:ring-1 hover:ring-sunday-purple">
                <span className={"rounded-full px-2.5 py-0.5 text-xs font-bold " + (STYLE[r.priority] ?? "")}>{PRIORITY_LABELS[r.priority]}</span>
                <span className="min-w-0 break-words font-semibold text-slate-900">{r.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      {items.length > SHOWN ? <p className="mt-2 text-xs text-slate-600">and {items.length - SHOWN} more</p> : null}
    </section>
  );
}
