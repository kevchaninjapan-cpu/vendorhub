// src/lib/brand/elite.ts
// What the Elite pack includes, as data, so the pricing page, the compare table and the home page agree.
// Each item has a switch in gates.ts, and appears only when its switch is on. Nothing is promised before it exists.
// Brand reference document, version 5, section 9.
import { ELITE_GATES } from "./gates";

export type EliteGate = keyof typeof ELITE_GATES;
export type EliteGates = Record<EliteGate, boolean>;
export type EliteItem = {
  gate: EliteGate;
  /** The line on the Elite card */
  card: string;
  /** The short label in the Compare all features table */
  row: string;
};

export const ELITE_ITEMS: readonly EliteItem[] = [
  {
    gate: "socialPromotion",
    card: "Your home included in VendorHub's Facebook and Instagram promotion of homes for sale, with up to $400 of paid promotion",
    row: "Included in VendorHub's promotion of homes for sale",
  },
  { gate: "featuredPlace", card: "A featured place on the VendorHub marketplace", row: "Featured place on the marketplace" },
  { gate: "launchCheck", card: "A launch check before you go live", row: "Launch check before you go live" },
  { gate: "higherPlacement", card: "Higher placement in search results", row: "Higher placement in search results" },
  { gate: "lawyerHandoff", card: "Lawyer handoff pack for your accepted offer", row: "Lawyer handoff pack" },
  { gate: "openHomeToolkit", card: "Open home toolkit", row: "Open home toolkit" },
  { gate: "weeklySummary", card: "Weekly performance summary", row: "Weekly performance summary" },
  { gate: "prioritySupport", card: "Priority support: we reply by the next business day", row: "Priority support" },
];

/** The lines for the Elite card. Only items whose switch is on. */
export function eliteFeatures(gates: EliteGates = ELITE_GATES): string[] {
  return ELITE_ITEMS.filter((i) => gates[i.gate]).map((i) => i.card);
}

/** Rows for the Compare all features table. Elite only. */
export function eliteCompareRows(gates: EliteGates = ELITE_GATES): { label: string; packs: [boolean, boolean, boolean] }[] {
  return ELITE_ITEMS.filter((i) => gates[i.gate]).map((i) => ({ label: i.row, packs: [false, false, true] as [boolean, boolean, boolean] }));
}
