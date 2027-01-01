import { getContactInterest } from "@/lib/crm/interest-server";
import { CATEGORY_LABELS, SCORE_DISCLAIMER, levelLabel, type CategoryKey } from "@/lib/crm/interest";
import { formatNzDate } from "@/lib/viewings/time";
import InterestOverrideForm from "./InterestOverrideForm";

const LEVEL_STYLE = { hot: "bg-red-100 text-red-800", warm: "bg-amber-100 text-amber-900", cold: "bg-blue-100 text-blue-900", none: "bg-slate-200 text-slate-800" } as const;
const ORDER: CategoryKey[] = ["communications", "documents", "viewings", "intent"];

// The interest score on a buyer's contact profile. Server component.
// The level comes first, then the reasons. The number is only a guide.
export default async function InterestCard({ listing, kind, id }: { listing: string; kind: string; id: string }) {
  const i = await getContactInterest(listing, kind, id);
  const auto = i.automatic;
  const e = i.effective;

  return (
    <section aria-labelledby="interest-heading" className="space-y-4 rounded-2xl bg-surface p-5">
      <h2 id="interest-heading" className="text-xl font-bold">
        Interest score
      </h2>

      {i.failed ? (
        <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm">
          The interest score could not be loaded. If you have not yet applied the CRM C3 database script, do that first.
        </p>
      ) : null}

      {kind !== "native" ? (
        <p className="text-sm text-slate-700">
          There is no automatic score for this contact. Their document access and viewings cannot be reliably linked to them, so use your own label below.
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-3">
            <span className={"rounded-full px-4 py-1.5 text-sm font-bold " + LEVEL_STYLE[e.level]}>{levelLabel(e.level, e.source)}</span>
            {e.source === "override" ? <span className="text-sm text-slate-700">Set by you</span> : null}
            {auto && e.source !== "override" && auto.activityCount > 0 ? <span className="text-sm text-slate-700">Guide score {auto.score} out of 100</span> : null}
          </div>

          {e.source === "override" && i.override ? (
            <p className="text-sm text-slate-700">
              {i.override.reason ? `You said: ${i.override.reason}. ` : ""}
              {i.override.expires_at ? `This lasts until ${formatNzDate(i.override.expires_at)}. ` : "This stays until you change it. "}
              {auto ? `VendorHub's automatic level is ${levelLabel(auto.level)}.` : ""}
            </p>
          ) : null}
          {e.overrideExpired ? <p className="text-sm text-slate-700">Your earlier override has ended, so the automatic level is showing again.</p> : null}

          {auto && auto.activityCount === 0 ? <p className="text-sm text-slate-600">This buyer has not yet done anything that counts towards a score.</p> : null}

          {auto && auto.items.length > 0 ? (
            <div className="space-y-2">
              <h3 className="font-bold">Why</h3>
              {ORDER.map((key) => {
                const cat = auto.categories.find((c) => c.key === key);
                const rows = auto.items.filter((x) => x.category === key);
                if (!cat || rows.length === 0) return null;
                return (
                  <div key={key} className="rounded-xl bg-white p-3 text-sm ring-1 ring-inset ring-slate-200">
                    <p className="font-semibold">
                      {CATEGORY_LABELS[key]}: {cat.points} point{cat.points === 1 ? "" : "s"}
                      {cat.capped ? ` (most counted is ${cat.cap})` : ""}
                    </p>
                    <ul className="mt-1 space-y-0.5 text-slate-700">
                      {rows.map((r, n) => (
                        <li key={`${key}:${n}`} className="flex justify-between gap-3">
                          <span>{r.text}</span>
                          <span className="shrink-0 text-xs text-slate-600">{r.points > 0 ? `+${r.points}` : r.points}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
              {auto.decay.exempt ? (
                <p className="text-xs text-slate-600">An offer is in progress, so this score is not reduced over time.</p>
              ) : auto.decay.factor < 1 ? (
                <p className="text-xs text-slate-600">
                  Reduced to {Math.round(auto.decay.factor * 100)}% because this buyer&apos;s last activity was {auto.decay.daysSinceActivity} days ago.
                </p>
              ) : null}
              {auto.minimumApplied ? (
                <p className="text-xs text-slate-600">An active offer keeps this buyer at least at {auto.minimumApplied}.</p>
              ) : null}
            </div>
          ) : null}

          <InterestOverrideForm listingId={listing} contactId={id} currentLevel={i.override?.level ?? "auto"} hasOverride={e.source === "override"} />
        </>
      )}

      <p className="text-xs text-slate-600">{SCORE_DISCLAIMER}</p>
    </section>
  );
}
