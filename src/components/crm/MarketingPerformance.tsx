import Link from "next/link";
import { getAttribution } from "@/lib/crm/attribution-server";
import {
  ATTRIBUTION_NOTES,
  MIN_SAMPLE,
  PERIODS,
  buildPeople,
  filterPeople,
  marketingHref,
  parseListing,
  parsePeriod,
  percent,
  summarise,
  type ChannelRow,
} from "@/lib/crm/attribution";

function Count({ part, whole }: { part: number; whole: number }) {
  const p = percent(part, whole);
  return (
    <span>
      {part}
      {p !== null ? <span className="ml-1 text-xs text-slate-600">({p}%)</span> : null}
    </span>
  );
}

function Row({ r, showTracked, strong }: { r: ChannelRow; showTracked: boolean; strong?: boolean }) {
  return (
    <tr className={strong ? "border-t-2 border-slate-300 font-bold" : "border-t border-slate-200"}>
      <th scope="row" className="whitespace-nowrap px-3 py-2 text-left font-semibold">
        {r.label}
      </th>
      <td className="px-3 py-2 text-right">{r.people}</td>
      {showTracked ? <td className="px-3 py-2 text-right text-slate-600">{r.tracked}</td> : null}
      <td className="px-3 py-2 text-right">
        <Count part={r.booked} whole={r.tracked} />
      </td>
      <td className="px-3 py-2 text-right">
        <Count part={r.viewed} whole={r.tracked} />
      </td>
      <td className="px-3 py-2 text-right">
        <Count part={r.offered} whole={r.tracked} />
      </td>
      <td className="px-3 py-2 text-right">
        <Count part={r.accepted} whole={r.tracked} />
      </td>
      <td className="px-3 py-2 text-right">
        <Count part={r.lost} whole={r.tracked} />
      </td>
    </tr>
  );
}

// Which channels people first came through, and how far they got. Server component. Counts only, no names.
export default async function MarketingPerformance({ period: periodParam, listing: listingParam }: { period: unknown; listing: unknown }) {
  const { raw, failed } = await getAttribution();
  const period = parsePeriod(periodParam);
  const listingId = parseListing(listingParam, raw.listings);
  const days = PERIODS.find((p) => p.key === period)?.days ?? null;

  const people = filterPeople(buildPeople(raw), { days, listingId });
  const s = summarise(people);
  const multiple = raw.listings.length > 1;
  const csv = marketingHref(period, listingId, "/account/marketing/export");

  return (
    <div className="space-y-6">
      {failed ? (
        <p role="alert" className="rounded-xl bg-amber-50 p-3 text-sm">
          Your marketing figures could not be loaded. If you have not yet applied the CRM E database script, do that first.
        </p>
      ) : null}

      <nav aria-label="Period" className="flex flex-wrap gap-2 text-xs">
        {PERIODS.map((p) => (
          <Link key={p.key} href={marketingHref(p.key, listingId)} aria-current={p.key === period ? "true" : undefined} className={"rounded-full px-3 py-1 font-bold " + (p.key === period ? "bg-sunday-purple text-white" : "bg-white ring-1 ring-slate-300")}>
            {p.label}
          </Link>
        ))}
      </nav>

      {multiple ? (
        <nav aria-label="Listing" className="flex flex-wrap gap-2 text-xs">
          <Link href={marketingHref(period, null)} className={"rounded-full px-3 py-1 font-bold " + (listingId === null ? "bg-sunday-purple text-white" : "bg-white ring-1 ring-slate-300")}>
            All listings
          </Link>
          {raw.listings.map((l) => (
            <Link key={l.id} href={marketingHref(period, l.id)} className={"rounded-full px-3 py-1 font-bold " + (listingId === l.id ? "bg-sunday-purple text-white" : "bg-white ring-1 ring-slate-300")}>
              {l.title}
            </Link>
          ))}
        </nav>
      ) : null}

      {s.rows.length === 0 && !failed ? (
        <p className="rounded-2xl bg-sunday-peach-soft p-6 text-sm">
          No contacts in this period yet. People appear here once they message you, email one of your property addresses, or you add them.
        </p>
      ) : null}

      {s.rows.length > 0 ? (
        <section aria-labelledby="channels-heading" className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="channels-heading" className="text-xl font-bold">
              Where your buyers came from
            </h2>
            <a href={csv} className="text-sm font-bold text-sunday-purple hover:underline">
              Download as a spreadsheet
            </a>
          </div>
          <div className="overflow-x-auto rounded-2xl bg-surface p-2 shadow-sm">
            <table className="w-full min-w-[34rem] text-sm">
              <thead>
                <tr className="text-xs uppercase tracking-wide text-slate-600">
                  <th scope="col" className="px-3 py-2 text-left">Channel</th>
                  <th scope="col" className="px-3 py-2 text-right">People</th>
                  {s.anyUntracked ? <th scope="col" className="px-3 py-2 text-right">Counted below</th> : null}
                  <th scope="col" className="px-3 py-2 text-right">Viewing booked</th>
                  <th scope="col" className="px-3 py-2 text-right">Viewed</th>
                  <th scope="col" className="px-3 py-2 text-right">Offer made</th>
                  <th scope="col" className="px-3 py-2 text-right">Accepted</th>
                  <th scope="col" className="px-3 py-2 text-right">Lost</th>
                </tr>
              </thead>
              <tbody>
                {s.rows.map((r) => (
                  <Row key={r.channel} r={r} showTracked={s.anyUntracked} />
                ))}
                <Row r={s.total} showTracked={s.anyUntracked} strong />
              </tbody>
            </table>
          </div>
          <p className="text-xs text-slate-600">
            Each figure is a count of people who reached that step or further. A percentage appears once a channel has {MIN_SAMPLE} or more people counted.
          </p>
        </section>
      ) : null}

      {s.total.lost > 0 ? (
        <section aria-labelledby="lost-heading" className="space-y-2 rounded-2xl bg-surface p-5 shadow-sm">
          <h2 id="lost-heading" className="text-xl font-bold">
            Why buyers did not go ahead
          </h2>
          {s.lostReasons.length > 0 ? (
            <ul className="space-y-1 text-sm">
              {s.lostReasons.map((r) => (
                <li key={r.key} className="flex justify-between gap-3 rounded-xl bg-white px-3 py-2 ring-1 ring-inset ring-slate-200">
                  <span>{r.label}</span>
                  <span className="font-semibold">{r.count}</span>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-xs text-slate-600">
            {s.noReason} lost buyer{s.noReason === 1 ? "" : "s"} with no reason recorded. You can add a reason from the buyer pipeline. Only you see these.
          </p>
        </section>
      ) : null}

      <section aria-labelledby="notes-heading" className="space-y-2 rounded-2xl bg-sunday-butter p-5">
        <h2 id="notes-heading" className="text-base font-bold">
          How to read this
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-sm text-slate-800">
          {ATTRIBUTION_NOTES.map((n) => (
            <li key={n}>{n}</li>
          ))}
        </ul>
        <p className="text-sm text-slate-800">
          For how many people looked at each listing, and where those visits came from, see the Insights tab on the listing.
        </p>
      </section>
    </div>
  );
}
