// src/components/pricing/savings.ts
// One place for the savings maths, so the home page calculator, the pricing page,
// the pack quiz and the "How it works" preview all give the same answer.
//
// Agent fees come from lib/valuation/agentFees (the LOWEST common fee structure,
// including GST). Pack prices come from packs.ts. Nothing is typed in by hand.
// "Estimated fee savings" = typical agent fees minus the pack's total cost, never below zero.
import { PACKS, packTotal, type Pack } from "./packs";
import { agentFeeBreakdown, type AgentFeeBreakdown } from "../../lib/valuation/agentFees";

export const DEFAULT_PRICE = 1_200_000;
export const DEFAULT_MONTHS = 2;
export const MAX_MONTHS = 12;

/** Range accepted when someone types an exact sale price. */
export const MIN_SALE_PRICE = 100_000;
export const MAX_SALE_PRICE = 20_000_000;

export type PackSavings = {
  pack: Pack;
  /** Upfront fee plus the monthly fee for the months listed, incl. GST */
  total: number;
  /** Estimated fee savings, never below zero */
  saving: number;
};

export type SavingsEstimate = {
  price: number;
  months: number;
  /** Typical agent fees incl. GST (lowest common structure) */
  agentFee: number;
  working: AgentFeeBreakdown;
  packs: PackSavings[];
};

/** Whole months from 1 to MAX_MONTHS. Anything else falls back to the default. */
export function clampMonths(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_MONTHS;
  return Math.min(MAX_MONTHS, Math.max(1, Math.round(value)));
}

/** The pack shown as "Recommended". */
export function featuredPack(): Pack {
  return PACKS.find((p) => p.featured) ?? PACKS[0];
}

export function estimateSavings(price: number, months: number): SavingsEstimate {
  const m = clampMonths(months);
  const working = agentFeeBreakdown(price);
  const agentFee = working.total;
  const packs = PACKS.map((pack) => {
    const total = packTotal(pack, m);
    return { pack, total, saving: Math.max(0, agentFee - total) };
  });
  return { price, months: m, agentFee, working, packs };
}

/**
 * Reads a typed sale price. Accepts "$1,200,000", "1200000", "1.2m" or "850k".
 * Returns null when it isn't a number or is outside the allowed range.
 */
export function parsePrice(text: string): number | null {
  const cleaned = text.toLowerCase().replace(/[\s,$]/g, "");
  const match = /^(\d+(?:\.\d+)?)([km])?$/.exec(cleaned);
  if (!match) return null;
  const factor = match[2] === "m" ? 1_000_000 : match[2] === "k" ? 1_000 : 1;
  const value = Math.round(Number(match[1]) * factor);
  if (!Number.isFinite(value) || value < MIN_SALE_PRICE || value > MAX_SALE_PRICE) return null;
  return value;
}
