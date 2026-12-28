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
  if (!Number.isFinite(price) || price <= 0) return 0;
  const firstTier = Math.min(price, s.firstTierCap) * s.firstTierRate;
  const remainder = Math.max(0, price - s.firstTierCap) * s.remainderRate;
  const commission = Math.max(firstTier + remainder, s.minimumFee ?? 0);
  return Math.round((commission + s.adminFee) * (1 + GST_RATE));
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

/** Formats a fee to the nearest $100, e.g. $31,970 -> "$32,000". */
export function formatFee(value: number): string {
  const rounded = Math.round(value / 100) * 100;
  return `$${rounded.toLocaleString("en-NZ")}`;
}
