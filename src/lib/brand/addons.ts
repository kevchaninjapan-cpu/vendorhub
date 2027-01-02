// src/lib/brand/addons.ts
// Which add-ons the pricing page shows.
// Open home hosting is not offered (brand reference document, version 5, decision 20).
// The two concierge add-ons wait for the lawyer (VH-043 question 6). See the switch in gates.ts.
import { ADDONS_CONCIERGE_LIVE } from "./gates";

export function addOnVisible(id: string, conciergeLive: boolean = ADDONS_CONCIERGE_LIVE): boolean {
  if (id === "hosting") return false;
  if (id === "listing" || id === "social") return conciergeLive;
  return true;
}
