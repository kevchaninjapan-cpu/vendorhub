// src/components/pricing/startingPrice.ts
// One place for the starting price wording.
// All prices come directly from packs.ts.

import { PACKS, nzd, type Pack } from "./packs";

/** The pack with the lowest upfront fee. */
export const STARTING_PACK: Pack = PACKS.reduce(
  (a, b) => (b.upfront < a.upfront ? b : a)
);

/** Returns the current starting price and monthly fee. */
export function startingPriceText(): string {
  return `From ${nzd(STARTING_PACK.upfront)} upfront + ${nzd(STARTING_PACK.monthly)}/month`;
}

/** Returns the complete starting price statement. */
export function startingPriceSentence(): string {
  return `${startingPriceText()} while listed. No sales commission.`;
}