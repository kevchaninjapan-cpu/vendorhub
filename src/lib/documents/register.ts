// src/lib/documents/register.ts
// The VendorHub property document register. Plain data and plain functions,
// no database or browser code, so it is quick to test.
//
// Requirement tiers are VendorHub readiness standards. They are not legal
// requirements for every New Zealand sale.

export type Ownership = "freehold" | "cross_lease" | "unit_title" | "leasehold" | "other" | "unknown";

export const OWNERSHIP_TYPES: readonly Ownership[] = ["unknown", "freehold", "cross_lease", "unit_title", "leasehold", "other"];

export const OWNERSHIP_LABELS: Record<Ownership, string> = {
  unknown: "Not yet confirmed",
  freehold: "Freehold",
  cross_lease: "Cross-lease",
  unit_title: "Unit title",
  leasehold: "Leasehold",
  other: "Other",
};

export type BaseDocType = "lim" | "title" | "building_report" | "sale_purchase_agreement" | "floor_plan" | "other";
export type Tier = "essential" | "conditional" | "recommended" | "optional";
export type Category = "council" | "legal" | "building" | "property" | "maintenance" | "unit_title" | "investment" | "sale" | "other";

export const CATEGORY_LABELS: Record<Category, string> = {
  council: "Council and compliance",
  legal: "Legal and ownership",
  building: "Building condition",
  property: "Property information",
  maintenance: "Maintenance and certificates",
  unit_title: "Unit title and body corporate",
  investment: "Rental and investment",
  sale: "Sale preparation",
  other: "Other",
};

export type DocKind = {
  id: string;
  label: string;
  category: Category;
  /** The existing database document type this kind is stored under. */
  docType: BaseDocType;
  tier: Tier;
  /** Ownership types where this document is required for the readiness checklist. */
  requiredFor?: Ownership[];
  /** How old the document can be before it is flagged. Omitted means age is not tracked. */
  maxAgeDays?: number;
  /** What to tell the seller when it is missing. */
  action: string;
};

export const DOCUMENT_KINDS: readonly DocKind[] = [
  // Essential
  { id: "lim", label: "LIM report", category: "council", docType: "lim", tier: "essential", maxAgeDays: 180, action: "Order a LIM from your local council and upload it." },
  { id: "title", label: "Record of title", category: "legal", docType: "title", tier: "essential", maxAgeDays: 90, action: "Get a current record of title (for example through your lawyer) and upload it." },
  { id: "building_report", label: "Building inspection report", category: "building", docType: "building_report", tier: "essential", maxAgeDays: 180, action: "Arrange a building inspection and upload the report." },
  { id: "pir", label: "Property information report or council property file", category: "council", docType: "other", tier: "essential", maxAgeDays: 365, action: "Request the council property file and upload it." },
  { id: "seller_disclosure", label: "Seller disclosure statement", category: "sale", docType: "other", tier: "essential", maxAgeDays: 30, action: "Complete a seller disclosure statement and upload it." },
  { id: "chattels_schedule", label: "Chattels and exclusions schedule", category: "sale", docType: "other", tier: "essential", action: "List what is included in and excluded from the sale and upload it." },
  // Conditional: required only for some ownership types
  { id: "cross_lease_agreement", label: "Cross-lease agreement", category: "legal", docType: "other", tier: "conditional", requiredFor: ["cross_lease"], action: "Upload the cross-lease documents from your lawyer." },
  { id: "flats_plan", label: "Flats plan", category: "legal", docType: "other", tier: "conditional", requiredFor: ["cross_lease"], action: "Upload the flats plan showing the current layout." },
  { id: "lease_agreement", label: "Lease agreement", category: "legal", docType: "other", tier: "conditional", requiredFor: ["leasehold"], action: "Upload the lease agreement." },
  { id: "unit_plan", label: "Unit plan", category: "unit_title", docType: "other", tier: "conditional", requiredFor: ["unit_title"], action: "Upload the unit plan." },
  { id: "utd_disclosure", label: "Unit title pre-contract disclosure statement", category: "unit_title", docType: "other", tier: "conditional", requiredFor: ["unit_title"], action: "Ask the body corporate for the disclosure statement and upload it." },
  { id: "body_corp_rules", label: "Body corporate rules", category: "unit_title", docType: "other", tier: "conditional", requiredFor: ["unit_title"], action: "Upload the current body corporate rules." },
  { id: "body_corp_levies", label: "Body corporate levies", category: "unit_title", docType: "other", tier: "conditional", requiredFor: ["unit_title"], action: "Upload the current levy information." },
  { id: "ltmp", label: "Long-term maintenance plan", category: "unit_title", docType: "other", tier: "conditional", requiredFor: ["unit_title"], action: "Upload the long-term maintenance plan." },
  // Conditional: where applicable, not counted as required
  { id: "covenants_easements", label: "Covenants and easements", category: "legal", docType: "other", tier: "conditional", action: "If your title lists covenants or easements, upload the documents." },
  { id: "building_consents", label: "Building consents", category: "council", docType: "other", tier: "conditional", action: "If building work has been done, upload the consents." },
  { id: "ccc", label: "Code Compliance Certificates", category: "council", docType: "other", tier: "conditional", action: "If consented work has been completed, upload the certificates." },
  { id: "resource_consents", label: "Resource consents", category: "council", docType: "other", tier: "conditional", action: "If any resource consents apply, upload them." },
  // Recommended
  { id: "floor_plan", label: "Floor plan", category: "property", docType: "floor_plan", tier: "recommended", action: "Add a floor plan that shows the current layout." },
  { id: "draft_sale_agreement", label: "Draft sale and purchase agreement", category: "sale", docType: "sale_purchase_agreement", tier: "recommended", action: "Ask your lawyer for a draft agreement to share with buyers." },
  { id: "rates", label: "Council rates information", category: "council", docType: "other", tier: "recommended", action: "Upload your latest rates notice." },
  { id: "drainage_plans", label: "Drainage and services plans", category: "council", docType: "other", tier: "recommended", action: "Upload drainage and services plans from the council file." },
  { id: "survey_plan", label: "Survey or boundary plan", category: "legal", docType: "other", tier: "recommended", action: "Upload the survey or boundary plan." },
  { id: "brochure", label: "Property brochure", category: "property", docType: "other", tier: "recommended", action: "Upload a brochure or information sheet." },
  { id: "renovation_history", label: "Renovation history", category: "maintenance", docType: "other", tier: "recommended", action: "Summarise renovations and upload supporting records." },
  { id: "natural_hazard", label: "Natural hazard information", category: "council", docType: "other", tier: "recommended", action: "Upload hazard information if it applies to the property." },
  { id: "body_corp_minutes", label: "Body corporate meeting minutes", category: "unit_title", docType: "other", tier: "recommended", action: "Upload recent body corporate minutes." },
  { id: "building_insurance", label: "Building insurance information", category: "unit_title", docType: "other", tier: "recommended", action: "Upload the building insurance summary." },
  // Optional
  { id: "structural_report", label: "Structural engineering report", category: "building", docType: "other", tier: "optional", action: "Upload if you have one." },
  { id: "geotechnical_report", label: "Geotechnical report", category: "building", docType: "other", tier: "optional", action: "Upload if you have one." },
  { id: "asbestos_report", label: "Asbestos assessment", category: "building", docType: "other", tier: "optional", action: "Upload if you have one." },
  { id: "meth_report", label: "Methamphetamine report", category: "building", docType: "other", tier: "optional", action: "Upload if you have one." },
  { id: "moisture_report", label: "Moisture and weathertightness report", category: "building", docType: "other", tier: "optional", action: "Upload if you have one." },
  { id: "flood_report", label: "Flood or drainage assessment", category: "building", docType: "other", tier: "optional", action: "Upload if you have one." },
  { id: "electrical_cert", label: "Electrical certificates", category: "maintenance", docType: "other", tier: "optional", action: "Upload if you have them." },
  { id: "plumbing_gas_cert", label: "Plumbing and gas certificates", category: "maintenance", docType: "other", tier: "optional", action: "Upload if you have them." },
  { id: "waterproofing_cert", label: "Waterproofing certificates", category: "maintenance", docType: "other", tier: "optional", action: "Upload if you have them." },
  { id: "warranties", label: "Roofing and cladding warranties", category: "maintenance", docType: "other", tier: "optional", action: "Upload if you have them." },
  { id: "solar_docs", label: "Solar system documentation", category: "maintenance", docType: "other", tier: "optional", action: "Upload if you have it." },
  { id: "healthy_homes", label: "Healthy Homes assessment", category: "investment", docType: "other", tier: "optional", action: "Upload if the property is tenanted." },
  { id: "rental_appraisal", label: "Rental appraisal", category: "investment", docType: "other", tier: "optional", action: "Upload if you have one." },
  { id: "tenancy_redacted", label: "Tenancy agreement (tenant details removed)", category: "investment", docType: "other", tier: "optional", action: "Remove tenant names and contact details before uploading." },
  { id: "valuation", label: "Independent registered valuation", category: "sale", docType: "other", tier: "optional", action: "Upload if you have one." },
  { id: "other", label: "Other supporting document", category: "other", docType: "other", tier: "optional", action: "Upload any other relevant document." },
];

export const KIND_IDS: readonly string[] = DOCUMENT_KINDS.map((k) => k.id);

export function kindById(id: string | null | undefined): DocKind | undefined {
  return DOCUMENT_KINDS.find((k) => k.id === id);
}

const LEGACY_KIND: Record<string, string> = {
  lim: "lim",
  title: "title",
  building_report: "building_report",
  sale_purchase_agreement: "draft_sale_agreement",
  floor_plan: "floor_plan",
  other: "other",
};

/**
 * The register kind of a stored document. An older document has no doc_kind,
 * so it takes the kind that matches its original type. A doc_kind that does not
 * match the stored doc_type is ignored.
 */
export function effectiveKind(doc: { doc_type: string; doc_kind?: string | null }): string {
  const k = kindById(doc.doc_kind);
  if (k && k.docType === doc.doc_type) return k.id;
  return LEGACY_KIND[doc.doc_type] ?? "other";
}

export type Currency = "not_tracked" | "date_needed" | "current" | "out_of_date";

/** Compares an issue date (YYYY-MM-DD) with the kind's age limit. */
export function currencyStatus(maxAgeDays: number | undefined, issuedOn: string | null | undefined, now: Date = new Date()): Currency {
  if (!maxAgeDays) return "not_tracked";
  if (!issuedOn || !/^\d{4}-\d{2}-\d{2}$/.test(issuedOn)) return "date_needed";
  const t = Date.parse(issuedOn + "T00:00:00Z");
  if (!Number.isFinite(t)) return "date_needed";
  const ageDays = Math.floor((now.getTime() - t) / 86_400_000);
  return ageDays > maxAgeDays ? "out_of_date" : "current";
}

export type PackDoc = {
  id: string;
  doc_type: string;
  doc_kind?: string | null;
  visibility: string;
  privacy_status?: string | null;
  issued_on?: string | null;
};

export type ItemStatus = "missing" | "needs_review" | "private" | "date_needed" | "out_of_date" | "ready";

export const STATUS_LABELS: Record<ItemStatus, string> = {
  missing: "Missing",
  needs_review: "Needs privacy review",
  private: "Set to Only me",
  date_needed: "Issue date needed",
  out_of_date: "Out of date",
  ready: "Ready",
};

export type PackItem = { kind: DocKind; status: ItemStatus; action: string };

/** The kinds that count towards the readiness checklist for an ownership type. */
export function requirementsFor(ownership: Ownership): DocKind[] {
  return DOCUMENT_KINDS.filter(
    (k) => k.tier === "essential" || (k.tier === "conditional" && (k.requiredFor ?? []).includes(ownership)),
  );
}

function statusFor(kind: DocKind, docs: PackDoc[], now: Date): ItemStatus {
  const mine = docs.filter((d) => effectiveKind(d) === kind.id);
  if (mine.length === 0) return "missing";
  const reviewed = mine.filter((d) => d.privacy_status === "seller_reviewed");
  if (reviewed.length === 0) return "needs_review";
  const shared = reviewed.filter((d) => d.visibility !== "private");
  if (shared.length === 0) return "private";
  const states = shared.map((d) => currencyStatus(kind.maxAgeDays, d.issued_on, now));
  if (states.some((s) => s === "current" || s === "not_tracked")) return "ready";
  if (states.some((s) => s === "out_of_date")) return "out_of_date";
  return "date_needed";
}

const STATUS_ACTIONS: Record<Exclude<ItemStatus, "missing" | "ready">, string> = {
  needs_review: "Complete the privacy review so buyers can see it.",
  private: "Change the access setting from Only me so buyers can see it.",
  date_needed: "Add the date this document was issued.",
  out_of_date: "Upload a newer copy.",
};

export type PackProgress = {
  items: PackItem[];
  required: number;
  ready: number;
  ownershipUnknown: boolean;
};

/** The seller's checklist: one row per required document. */
export function packProgress(docs: PackDoc[], ownership: Ownership, now: Date = new Date()): PackProgress {
  const items = requirementsFor(ownership).map((kind): PackItem => {
    const status = statusFor(kind, docs, now);
    const action = status === "missing" ? kind.action : status === "ready" ? "" : STATUS_ACTIONS[status];
    return { kind, status, action };
  });
  return {
    items,
    required: items.length,
    ready: items.filter((i) => i.status === "ready").length,
    ownershipUnknown: ownership === "unknown",
  };
}

/** True when a buyer would need the seller's approval to download this document. */
export function needsSellerApproval(doc: { requires_seller_approval?: boolean | null; reveals_address?: boolean | null }, addressMasked: boolean): boolean {
  if (doc.requires_seller_approval) return true;
  return addressMasked && doc.reveals_address !== false;
}
