import Link from "next/link";
import { getRecommendations } from "@/lib/crm/recommendations-server";
import { CATEGORY_LABELS, PRIORITY_LABELS, RECOMMENDATION_NOTE, countByPriority, type Category, type Priority, type Rec } from "@/lib/crm/recommendations";
import RecommendationControls from "./RecommendationControls";
import AddAsTaskButton from "./AddAsTaskButton";
import SaleMilestonesNotice from "./SaleMilestonesNotice";

const PRIORITY_STYLE: Record<Priority, string> = {
  urgent: "bg-red-100 text-red-800",
  high: "bg-orange-100 text-orange-900",
  medium: "bg-amber-100 text-amber-900",
  low: "bg-blue-100 text-blue-900",
  positive: "bg-emerald-100 text-emerald-800",
};
const CATEGORIES = Object.keys(CATEGORY_LABELS) as Category[];

function Card({ r, hidden, showListing }: { r: Rec; hidden: boolean; showListing: boolean }) {
  return (
    <article className="space-y-2 rounded-2xl bg-white p-4 ring-1 ring-inset ring-slate-200">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={"rounded-full px-3 py-1 font-bold " + PRIORITY_STYLE[r.priority]}>{PRIORITY_LABELS[r.priority]}</span>
        <span className="font-semibold text-slate-700">{CATEGORY_LABELS[r.category]}</span>
        {showListing ? <span className="text-slate-600">{r.listingTitle}</span> : null}
      </div>
      <h3 className="break-words text-base font-bold">{r.title}</h3>
      <p className="text-sm text-slate-700">{r.detail}</p>
      <details className="text-sm">
        <summary className="cursor-pointer font-semibold text-sunday-purple">Why am I seeing this?</summary>
        <ul className="mt-1 list-disc space-y-0.5 pl-5 text-slate-700">
          {r.evidence.map((e, i) => (
            <li key={i}>{e}</li>
          ))}
        </ul>
      </details>
      <div className="flex flex-wrap items-center gap-3">
        <Link href={r.href} className="rounded-full bg-sunday-purple px-4 py-1.5 text-xs font-bold text-white">
          {r.action}
        </Link>
        {hidden ? null : <AddAsTaskButton recKey={r.key} listingId={r.listingId} title={r.title} />}
        <RecommendationControls listingId={r.listingId} recKey={r.key} fingerprint={r.fingerprint} hidden={hidden} />
      </div>
    </article>
  );
}

// The recommended actions page. Server component. It only suggests. Nothing is sent to a buyer.
export default async function RecommendedActions({ category }: { category: string }) {
  const res = await getRecommendations();
  const active = (CATEGORIES as string[]).includes(category) ? (category as Category) : null;
  const shown = active ? res.visible.filter((r) => r.category === active) : res.visible;
  const counts = countByPriority(res.visible);
  const multiple = res.listingCount > 1;

  return (
    <div className="space-y-5">
      <SaleMilestonesNotice />
      <p className="text-sm text-slate-600">{RECOMMENDATION_NOTE}</p>

      {res.failed ? (
        <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm">
          {res.skipped > 0 ? `${res.skipped} listing${res.skipped === 1 ? "" : "s"} could not be checked, so some suggestions may be missing. ` : "Some information could not be loaded. "}
          If you have not yet applied the CRM C4 database script, do that first.
        </p>
      ) : null}

      <ul className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
        {(["urgent", "high", "medium", "low"] as Priority[]).map((p) => (
          <li key={p} className="rounded-xl bg-surface p-3">
            <span className="block text-2xl font-extrabold">{counts[p]}</span>
            {PRIORITY_LABELS[p]}
          </li>
        ))}
      </ul>

      <nav aria-label="Filter by type" className="flex flex-wrap gap-2 text-xs">
        <Link href="/account/actions" className={"rounded-full px-3 py-1 font-bold " + (active ? "bg-white ring-1 ring-slate-300" : "bg-sunday-purple text-white")}>
          All
        </Link>
        {CATEGORIES.map((c) => (
          <Link key={c} href={`/account/actions?category=${c}`} className={"rounded-full px-3 py-1 font-bold " + (active === c ? "bg-sunday-purple text-white" : "bg-white ring-1 ring-slate-300")}>
            {CATEGORY_LABELS[c]}
          </Link>
        ))}
      </nav>

      {shown.length === 0 && !res.failed ? (
        <p className="rounded-2xl bg-sunday-mint p-5 text-sm">Nothing needs your attention right now.</p>
      ) : null}

      <div className="space-y-3">
        {shown.map((r) => (
          <Card key={`${r.listingId}:${r.key}`} r={r} hidden={false} showListing={multiple} />
        ))}
      </div>

      {res.hidden.length > 0 ? (
        <details className="rounded-2xl bg-surface p-4">
          <summary className="cursor-pointer text-sm font-bold">Hidden for now ({res.hidden.length})</summary>
          <div className="mt-3 space-y-3">
            {res.hidden.map((r) => (
              <Card key={`${r.listingId}:${r.key}`} r={r} hidden showListing={multiple} />
            ))}
          </div>
        </details>
      ) : null}

      <p className="text-xs text-slate-600">Marketing performance suggestions are part of the Pro and Elite packs.</p>
    </div>
  );
}
