// Typical New Zealand real estate agent fees, used to show sellers what
// commission could cost on their home. Agency names are deliberately not shown.
//
// Keep these rates up to date. Agencies change them, so check before launch
// and every few months after. Rates are before GST; results include GST.

export type AgentFeeStructure = {
  id: string;
  firstTierRate: number; // e.g. 0.0395 = 3.95%
  firstTierCap: number; // first tier applies up to this price
  remainderRate: number; // rate on the price above the cap
  minimumFee?: number; // minimum commission before GST
  adminFee: number; // flat admin or marketing fee before GST
};

export const GST_RATE = 0.15;

export const AGENT_FEE_STRUCTURES: AgentFeeStructure[] = [
  { id: "A", firstTierRate: 0.0395, firstTierCap: 400_000, remainderRate: 0.02, minimumFee: 11_000, adminFee: 0 },
  { id: "B", firstTierRate: 0.0395, firstTierCap: 400_000, remainderRate: 0.02, minimumFee: 11_000, adminFee: 550 },
  { id: "C", firstTierRate: 0.0395, firstTierCap: 500_000, remainderRate: 0.025, adminFee: 750 },
  { id: "D", firstTierRate: 0.04, firstTierCap: 500_000, remainderRate: 0.025, adminFee: 600 },
];

export const AGENT_FEE_NOTE =
  "Agent fees are indicative, based on commission structures commonly published or quoted by New Zealand agencies, and include GST. Actual fees vary and can be negotiated.";

/** Total agent fee for one structure, including GST, rounded to the dollar. */
export function agentFeeInclGst(price: number, s: AgentFeeStructure): number {
  return agentFeeBreakdown(price, s).total;
}

/** Lowest and highest typical agent fee for a price, including GST. */
export function agentFeeRange(
  price: number,
  structures: AgentFeeStructure[] = AGENT_FEE_STRUCTURES,
): { low: number; high: number } {
  const fees = structures.map((s) => agentFeeInclGst(price, s));
  if (fees.length === 0) return { low: 0, high: 0 };
  return { low: Math.min(...fees), high: Math.max(...fees) };
}

/** The structure that gives the lowest total fee for this price. */
export function lowestStructure(
  price: number,
  structures: AgentFeeStructure[] = AGENT_FEE_STRUCTURES,
): AgentFeeStructure {
  return structures.reduce((best, s) => (agentFeeInclGst(price, s) < agentFeeInclGst(price, best) ? s : best));
}

export type AgentFeeBreakdown = {
  structure: AgentFeeStructure;
  firstTierAmount: number; // part of the price charged at the first rate
  firstTierFee: number;
  remainderAmount: number; // part of the price charged at the second rate
  remainderFee: number;
  commission: number; // after any minimum fee, before GST
  minimumApplied: boolean;
  adminFee: number;
  gst: number;
  total: number; // including GST
};

/** Line-by-line working for one structure, so the figure can be shown transparently. */
export function agentFeeBreakdown(price: number, s: AgentFeeStructure = lowestStructure(price)): AgentFeeBreakdown {
  const p = Number.isFinite(price) && price > 0 ? price : 0;
  const firstTierAmount = Math.min(p, s.firstTierCap);
  const remainderAmount = Math.max(0, p - s.firstTierCap);
  const firstTierFee = firstTierAmount * s.firstTierRate;
  const remainderFee = remainderAmount * s.remainderRate;
  const tiered = firstTierFee + remainderFee;
  const minimumApplied = p > 0 && s.minimumFee != null && tiered < s.minimumFee;
  const commission = p > 0 ? Math.max(tiered, s.minimumFee ?? 0) : 0;
  const adminFee = p > 0 ? s.adminFee : 0;
  const total = Math.round((commission + adminFee) * (1 + GST_RATE));
  const gst = total - Math.round(commission) - Math.round(adminFee);
  return {
    structure: s,
    firstTierAmount,
    firstTierFee: Math.round(firstTierFee),
    remainderAmount,
    remainderFee: Math.round(remainderFee),
    commission: Math.round(commission),
    minimumApplied,
    adminFee: Math.round(adminFee),
    gst,
    total,
  };
}

function pct(rate: number): string {
  return `${(rate * 100).toFixed(2).replace(/\.?0+$/, "")}%`;
}

function shortMoney(n: number): string {
  if (n >= 1_000_000) return `$${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}m`;
  if (n >= 1_000) return `$${Math.round(n / 1_000)}k`;
  return `$${n}`;
}

/** One-line formula, e.g. "3.95% on the first $400k + 2% on the rest, plus GST". */
export function describeStructure(s: AgentFeeStructure): string {
  const admin = s.adminFee > 0 ? ` + $${s.adminFee.toLocaleString("en-NZ")} admin fee` : "";
  return `${pct(s.firstTierRate)} on the first ${shortMoney(s.firstTierCap)} + ${pct(s.remainderRate)} on the rest${admin}, plus GST`;
}

/** Percentage label for a rate, e.g. 0.0395 -> "3.95%". */
export const ratePct = pct;

/**
 * The two published structures behind the "what agent commission can cost" examples on the pricing pages.
 * Lower: the example on Settled, the Real Estate Authority's consumer site: 3% of the first $400,000 and 2% of the rest.
 *   Settled does not say whether its example includes GST, so it is shown before GST, with GST added beneath it.
 * Higher: the first structure above: 3.95% of the first $400,000 and 2% of the rest, with an $11,000 minimum.
 * Neither includes an admin fee or marketing, which agents usually charge on top.
 * Update EXAMPLE_FEES_CHECKED each time these are checked against published rates.
 */
export const EXAMPLE_LOW_STRUCTURE: AgentFeeStructure = { id: "S", firstTierRate: 0.03, firstTierCap: 400_000, remainderRate: 0.02, adminFee: 0 };
export const EXAMPLE_HIGH_STRUCTURE: AgentFeeStructure = { id: "H", firstTierRate: 0.0395, firstTierCap: 400_000, remainderRate: 0.02, minimumFee: 11_000, adminFee: 0 };
export const EXAMPLE_FEES_CHECKED = "2 January 2027";

export type AgentFeeExampleRange = {
  /** Example commission before GST: the lower and higher structures */
  low: number;
  high: number;
  /** The same two figures with 15% GST added, rounded to the dollar */
  lowInclGst: number;
  highInclGst: number;
  lowWorking: AgentFeeBreakdown;
  highWorking: AgentFeeBreakdown;
};

/** What agent commission can cost for a price: a lower and a higher published example, before and after GST. */
export function agentFeeExampleRange(price: number): AgentFeeExampleRange {
  const lowWorking = agentFeeBreakdown(price, EXAMPLE_LOW_STRUCTURE);
  const highWorking = agentFeeBreakdown(price, EXAMPLE_HIGH_STRUCTURE);
  return {
    low: lowWorking.commission,
    high: highWorking.commission,
    lowInclGst: lowWorking.total,
    highInclGst: highWorking.total,
    lowWorking,
    highWorking,
  };
}

/** Formats a fee to the nearest $100, e.g. $31,970 -> "$32,000". */
export function formatFee(value: number): string {
  const rounded = Math.round(value / 100) * 100;
  return `$${rounded.toLocaleString("en-NZ")}`;
}
