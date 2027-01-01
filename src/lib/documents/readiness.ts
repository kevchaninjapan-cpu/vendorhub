// src/lib/documents/readiness.ts
// The Ready to buy standard, in plain code. It mirrors the database rule
// listing_ready_to_buy(), which is what actually decides the badge. This copy
// only explains to the seller what is still needed.
import { packProgress, type Ownership, type PackDoc, type PackItem, type PackProgress } from "./register";

export type Blocker = { id: string; label: string; action: string };

export type Readiness = {
  eligible: boolean;
  blockers: Blocker[];
  progress: PackProgress;
  buildingReportExempt: boolean;
};

export type ReadinessInput = {
  docs: PackDoc[];
  ownership: Ownership;
  propertyType: string | null;
  weathertightnessDisclosed: boolean;
  sellerVerified: boolean;
};

/** A bare section has no building to inspect, so it does not need a building report. */
export function buildingReportExempt(propertyType: string | null | undefined): boolean {
  return propertyType === "section";
}

export function badgeReadiness(input: ReadinessInput, now: Date = new Date()): Readiness {
  const exempt = buildingReportExempt(input.propertyType);
  const full = packProgress(input.docs, input.ownership, now);
  const items: PackItem[] = exempt ? full.items.filter((i) => i.kind.id !== "building_report") : full.items;
  const progress: PackProgress = {
    ...full,
    items,
    required: items.length,
    ready: items.filter((i) => i.status === "ready").length,
  };

  const blockers: Blocker[] = [];
  if (!input.sellerVerified) {
    blockers.push({ id: "identity", label: "Seller identity verified", action: "Complete identity verification in your account." });
  }
  if (input.ownership === "unknown") {
    blockers.push({ id: "ownership", label: "Ownership type confirmed", action: "Choose how the property is owned so we know which documents apply." });
  }
  if (!input.weathertightnessDisclosed) {
    blockers.push({ id: "weathertightness", label: "Weathertightness disclosed", action: "Tick the weathertightness disclosure in your listing's Disclosures step." });
  }
  for (const i of items) {
    if (i.status !== "ready") blockers.push({ id: i.kind.id, label: i.kind.label, action: i.action });
  }
  return { eligible: blockers.length === 0, blockers, progress, buildingReportExempt: exempt };
}

export const BADGE_DISCLAIMER =
  "The Ready to buy badge shows that the seller has prepared the essential property documents required by VendorHub's standard. It does not certify the property's condition, legal compliance, suitability or value. Get your own independent advice.";
