import Link from "next/link";
import { getInterestGroups } from "@/lib/crm/interest-server";
import { levelLabel } from "@/lib/crm/interest";

const LEVEL_STYLE = { hot: "bg-red-100 text-red-800", warm: "bg-amber-100 text-amber-900", cold: "bg-blue-100 text-blue-900", none: "bg-slate-200 text-slate-800" } as const;
const SHOWN = 10;

// Registered buyers on each listing, ordered by interest level. A guide for who to follow up first.
export default async function BuyerInterestList() {
  const { groups, failed } = await getInterestGroups();
  if (groups.length === 0 && !failed) return null;

  return (
    <section aria-labelledby="interest-list-heading" className="space-y-3 rounded-2xl bg-surface p-5">
      <h2 id="interest-list-heading" className="text-xl font-bold">
        Buyer interest
      </h2>
      <p className="text-sm text-slate-600">
        Registered buyers who have contacted you, with the reasons behind each level. It reflects what they have done with your property. It is a guide for who to follow up
        first, not a prediction.
      </p>
      {failed ? (
        <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm">
          Some interest levels could not be loaded. If you have not yet applied the CRM C3 database script, do that first.
        </p>
      ) : null}
      {groups.map((g) => (
        <div key={g.listingId} className="space-y-2">
          <h3 className="text-sm font-bold">{g.title}</h3>
          <ul className="space-y-2">
            {g.rows.slice(0, SHOWN).map((r) => (
              <li key={r.contactId}>
                <Link
                  href={`/account/contacts/${g.listingId}/native/${r.contactId}`}
                  className="block rounded-xl bg-white p-3 text-sm ring-1 ring-inset ring-slate-200 hover:ring-sunday-purple"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="break-all font-semibold">{r.name}</span>
                    <span className={"rounded-full px-3 py-1 text-xs font-bold " + LEVEL_STYLE[r.level]}>
                      {levelLabel(r.level, r.source)}
                      {r.source === "override" ? " (set by you)" : ""}
                    </span>
                  </div>
                  {r.reasons.length > 0 ? <p className="mt-1 text-xs text-slate-600">{r.reasons.join(". ")}</p> : null}
                </Link>
              </li>
            ))}
          </ul>
          {g.rows.length > SHOWN ? <p className="text-xs text-slate-600">and {g.rows.length - SHOWN} more</p> : null}
        </div>
      ))}
    </section>
  );
}
