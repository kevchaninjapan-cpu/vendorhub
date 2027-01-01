// src/lib/documents/badge-rule.ts
// The Ready to buy rule including the street address check. It mirrors the database function
// listing_ready_to_buy(), which is what actually decides the badge. This copy only explains to the
// seller what is still needed.
//
// The address check: if a listing hides its street address, a required document only counts if buyers
// can actually get it. That means either a copy with the address removed from the file, or a document the
// seller has chosen to control themselves. A document the seller chose to control still counts, and the
// seller is told that buyers must ask first.
import { badgeReadiness as baseReadiness, buildingReportExempt, type Blocker, type Readiness, type ReadinessInput } from "./readiness";
import { currencyStatus, effectiveKind, needsSellerApproval, requirementsFor } from "./register";
import type { GatingDoc } from "./gating";

export type AddressRuleInput = Omit<ReadinessInput, "docs"> & {
  docs: GatingDoc[];
  /** True or left out means the listing hides its street address, which is also how the database reads it. */
  addressMasked?: boolean;
};

export type BadgeReadiness = Readiness & {
  /** Required documents that count for the badge only because the seller made buyers ask for approval. */
  approvalNotes: string[];
};

function isCurrent(maxAgeDays: number | undefined, issuedOn: string | null | undefined, now: Date): boolean {
  const s = currencyStatus(maxAgeDays, issuedOn, now);
  return s === "current" || s === "not_tracked";
}

export function badgeReadiness(input: AddressRuleInput, now: Date = new Date()): BadgeReadiness {
  const { addressMasked, docs, ...rest } = input;
  const base = baseReadiness({ ...rest, docs }, now);
  const masked = addressMasked !== false;
  const exempt = buildingReportExempt(input.propertyType);

  const added: Blocker[] = [];
  const approvalNotes: string[] = [];

  for (const kind of requirementsFor(input.ownership)) {
    if (exempt && kind.id === "building_report") continue;

    // Documents that would otherwise count: reviewed, shared and not out of date.
    const qualifying = docs.filter(
      (d) => effectiveKind(d) === kind.id && d.privacy_status === "seller_reviewed" && d.visibility !== "private" && isCurrent(kind.maxAgeDays, d.issued_on, now),
    );
    if (qualifying.length === 0) continue; // the ordinary checks already say what is missing

    // Counts unless it shows a hidden address and the seller has not chosen to control it.
    const counting = qualifying.filter((d) => !(masked && d.reveals_address !== false && d.requires_seller_approval !== true));
    if (counting.length === 0) {
      added.push({
        id: `address:${kind.id}`,
        label: `${kind.label} shows your street address`,
        action:
          "Your listing hides its street address, so buyers cannot download this yet. Upload a copy with the address removed from the file itself, or choose to require your approval for it.",
      });
      continue;
    }

    // Counts, but only because the seller is approving buyers one by one.
    if (qualifying.every((d) => needsSellerApproval(d, masked))) approvalNotes.push(kind.label);
  }

  return { ...base, eligible: base.eligible && added.length === 0, blockers: [...base.blockers, ...added], approvalNotes };
}
