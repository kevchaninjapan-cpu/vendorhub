// src/components/pricing/workedExample.ts
// The four-price example shown beside "What you pay": what agent commission can cost, next to each pack.
// Plain code with no page code in it, so the figures can be tested. Everything comes from agentFees.ts and packs.ts,
// so it always matches the savings calculator. Nothing is typed in by hand.
import { PACKS, nzd, packTotal, type PackId } from "./packs";
import {
  EXAMPLE_FEES_CHECKED,
  EXAMPLE_HIGH_STRUCTURE,
  EXAMPLE_LOW_STRUCTURE,
  agentFeeExampleRange,
  ratePct,
} from "../../lib/valuation/agentFees";
import { DEFAULT_MONTHS } from "./savings";

export const WORKED_PRICES: readonly number[] = [600_000, 800_000, 1_000_000, 1_500_000];
export const WORKED_MONTHS = DEFAULT_MONTHS;

export type WorkedRow = {
  price: number;
  /** Example agent commission before GST: the lower and higher published structures */
  low: number;
  high: number;
  /** The same two figures with 15% GST added */
  lowInclGst: number;
  highInclGst: number;
  /** What each pack costs for the months shown, including GST */
  packs: { id: PackId; name: string; total: number }[];
};

export function workedExample(prices: readonly number[] = WORKED_PRICES, months: number = WORKED_MONTHS): WorkedRow[] {
  return prices.map((price) => {
    const r = agentFeeExampleRange(price);
    return {
      price,
      low: r.low,
      high: r.high,
      lowInclGst: r.lowInclGst,
      highInclGst: r.highInclGst,
      packs: PACKS.map((p) => ({ id: p.id, name: p.name, total: packTotal(p, months) })),
    };
  });
}

/** What a pack costs if the home is listed for a full year, so the monthly fee is never hidden. */
export function yearTotal(id: PackId): number {
  const p = PACKS.find((x) => x.id === id);
  return p ? packTotal(p, 12) : 0;
}

/** The assumptions that go under the table, worked out from the same structures the figures use. */
export function assumptionsText(months: number = WORKED_MONTHS): string {
  const lo = EXAMPLE_LOW_STRUCTURE;
  const hi = EXAMPLE_HIGH_STRUCTURE;
  const min = hi.minimumFee ? ` with a ${nzd(hi.minimumFee)} minimum` : "";
  return (
    `Lower figure: ${ratePct(lo.firstTierRate)} of the first ${nzd(lo.firstTierCap)} plus ${ratePct(lo.remainderRate)} of the rest, ` +
    `the example given by Settled, the Real Estate Authority's consumer site. Settled does not say whether its example includes GST. ` +
    `Higher figure: ${ratePct(hi.firstTierRate)} of the first ${nzd(hi.firstTierCap)} plus ${ratePct(hi.remainderRate)} of the rest${min}, ` +
    `a widely published structure. Neither includes an agent's admin fee or marketing, which are usually extra. ` +
    `VendorHub totals are the upfront fee plus the monthly fee for ${months} months, GST included. ` +
    `The monthly fee runs while you are listed, so a longer sale costs more: Elite for 12 months is ${nzd(yearTotal("elite"))}. ` +
    `Checked ${EXAMPLE_FEES_CHECKED}.`
  );
}
