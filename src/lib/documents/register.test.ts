import { describe, expect, it } from "vitest";
import {
  DOCUMENT_KINDS,
  KIND_IDS,
  currencyStatus,
  effectiveKind,
  kindById,
  needsSellerApproval,
  packProgress,
  requirementsFor,
  type PackDoc,
} from "./register";

const NOW = new Date("2027-01-10T00:00:00Z");
const doc = (over: Partial<PackDoc> & { doc_type: string }): PackDoc => ({
  id: "d" + Math.random().toString(36).slice(2, 8),
  visibility: "verified_buyers",
  privacy_status: "seller_reviewed",
  issued_on: "2026-12-20",
  ...over,
});

describe("document register", () => {
  it("has unique kind ids", () => {
    expect(new Set(KIND_IDS).size).toBe(KIND_IDS.length);
  });

  it("stores every kind under an existing database document type", () => {
    const allowed = ["lim", "title", "building_report", "sale_purchase_agreement", "floor_plan", "other"];
    for (const k of DOCUMENT_KINDS) expect(allowed).toContain(k.docType);
  });

  it("keeps LIM and title on their own database types, so the badge rule still sees them", () => {
    expect(kindById("lim")?.docType).toBe("lim");
    expect(kindById("title")?.docType).toBe("title");
  });
});

describe("requirements by ownership", () => {
  const ids = (o: Parameters<typeof requirementsFor>[0]) => requirementsFor(o).map((k) => k.id);

  it("always requires the six essential documents", () => {
    for (const o of ["freehold", "unknown", "other"] as const) {
      for (const id of ["lim", "title", "building_report", "pir", "seller_disclosure", "chattels_schedule"]) expect(ids(o)).toContain(id);
      expect(ids(o).length).toBe(6);
    }
  });

  it("adds cross-lease documents only for cross-lease", () => {
    expect(ids("cross_lease")).toContain("cross_lease_agreement");
    expect(ids("cross_lease")).toContain("flats_plan");
    expect(ids("freehold")).not.toContain("flats_plan");
  });

  it("adds unit title documents only for unit title", () => {
    expect(ids("unit_title")).toContain("utd_disclosure");
    expect(ids("unit_title")).toContain("ltmp");
    expect(ids("freehold")).not.toContain("utd_disclosure");
  });

  it("adds the lease for leasehold", () => {
    expect(ids("leasehold")).toContain("lease_agreement");
  });
});

describe("effective kind", () => {
  it("uses the stored kind when it matches the document type", () => {
    expect(effectiveKind({ doc_type: "other", doc_kind: "pir" })).toBe("pir");
  });
  it("ignores a kind that does not match the stored type", () => {
    expect(effectiveKind({ doc_type: "other", doc_kind: "lim" })).toBe("other");
  });
  it("maps older documents from their original type", () => {
    expect(effectiveKind({ doc_type: "lim" })).toBe("lim");
    expect(effectiveKind({ doc_type: "sale_purchase_agreement" })).toBe("draft_sale_agreement");
    expect(effectiveKind({ doc_type: "other", doc_kind: null })).toBe("other");
  });
});

describe("currency", () => {
  it("is not tracked without an age limit", () => {
    expect(currencyStatus(undefined, null, NOW)).toBe("not_tracked");
  });
  it("needs a date when an age limit applies", () => {
    expect(currencyStatus(180, null, NOW)).toBe("date_needed");
    expect(currencyStatus(180, "not a date", NOW)).toBe("date_needed");
  });
  it("is current inside the limit and out of date beyond it", () => {
    expect(currencyStatus(180, "2026-12-20", NOW)).toBe("current");
    expect(currencyStatus(90, "2026-09-01", NOW)).toBe("out_of_date");
  });
});

describe("pack progress", () => {
  it("starts with everything missing", () => {
    const p = packProgress([], "freehold", NOW);
    expect(p.required).toBe(6);
    expect(p.ready).toBe(0);
    expect(p.items.every((i) => i.status === "missing")).toBe(true);
    expect(p.items[0].action.length).toBeGreaterThan(0);
  });

  it("flags unknown ownership", () => {
    expect(packProgress([], "unknown", NOW).ownershipUnknown).toBe(true);
    expect(packProgress([], "freehold", NOW).ownershipUnknown).toBe(false);
  });

  it("counts a reviewed, shared, current document as ready", () => {
    const p = packProgress([doc({ doc_type: "lim" })], "freehold", NOW);
    expect(p.items.find((i) => i.kind.id === "lim")?.status).toBe("ready");
    expect(p.ready).toBe(1);
  });

  it("does not count a document that has not had its privacy review", () => {
    const p = packProgress([doc({ doc_type: "lim", privacy_status: "not_reviewed" })], "freehold", NOW);
    expect(p.items.find((i) => i.kind.id === "lim")?.status).toBe("needs_review");
    expect(p.ready).toBe(0);
  });

  it("does not count a document set to Only me", () => {
    const p = packProgress([doc({ doc_type: "title", visibility: "private" })], "freehold", NOW);
    expect(p.items.find((i) => i.kind.id === "title")?.status).toBe("private");
  });

  it("flags an out-of-date document and one missing its date", () => {
    const old = packProgress([doc({ doc_type: "lim", issued_on: "2025-01-01" })], "freehold", NOW);
    expect(old.items.find((i) => i.kind.id === "lim")?.status).toBe("out_of_date");
    const none = packProgress([doc({ doc_type: "lim", issued_on: null })], "freehold", NOW);
    expect(none.items.find((i) => i.kind.id === "lim")?.status).toBe("date_needed");
  });

  it("is ready if any one copy qualifies", () => {
    const p = packProgress(
      [doc({ doc_type: "lim", issued_on: "2025-01-01" }), doc({ doc_type: "lim", issued_on: "2026-12-01" })],
      "freehold",
      NOW,
    );
    expect(p.items.find((i) => i.kind.id === "lim")?.status).toBe("ready");
  });

  it("recognises documents stored as other through their kind", () => {
    const p = packProgress([doc({ doc_type: "other", doc_kind: "chattels_schedule", issued_on: null })], "freehold", NOW);
    expect(p.items.find((i) => i.kind.id === "chattels_schedule")?.status).toBe("ready");
  });
});

describe("seller approval rule", () => {
  it("requires approval when the seller asks for it", () => {
    expect(needsSellerApproval({ requires_seller_approval: true, reveals_address: false }, false)).toBe(true);
  });
  it("requires approval for a copy showing a hidden address", () => {
    expect(needsSellerApproval({ requires_seller_approval: false, reveals_address: true }, true)).toBe(true);
  });
  it("treats an unknown address answer as showing the address when the address is hidden", () => {
    expect(needsSellerApproval({ requires_seller_approval: false, reveals_address: null }, true)).toBe(true);
  });
  it("does not require approval for a redacted copy", () => {
    expect(needsSellerApproval({ requires_seller_approval: false, reveals_address: false }, true)).toBe(false);
  });
  it("does not require approval when the address is public", () => {
    expect(needsSellerApproval({ requires_seller_approval: false, reveals_address: true }, false)).toBe(false);
  });
});
