import { describe, expect, it } from "vitest";
import { BADGE_DISCLAIMER, badgeReadiness, buildingReportExempt, type ReadinessInput } from "./readiness";
import type { PackDoc } from "./register";

const NOW = new Date("2027-01-10T00:00:00Z");
let n = 0;
const d = (doc_type: string, doc_kind: string | null = null, over: Partial<PackDoc> = {}): PackDoc => ({
  id: "d" + ++n,
  doc_type,
  doc_kind,
  visibility: "verified_buyers",
  privacy_status: "seller_reviewed",
  issued_on: "2026-12-28",
  ...over,
});

const essentials = (): PackDoc[] => [
  d("lim"),
  d("title"),
  d("building_report"),
  d("other", "pir"),
  d("other", "seller_disclosure"),
  d("other", "chattels_schedule"),
];

const base = (over: Partial<ReadinessInput> = {}): ReadinessInput => ({
  docs: essentials(),
  ownership: "freehold",
  propertyType: "house",
  weathertightnessDisclosed: true,
  sellerVerified: true,
  ...over,
});

const ids = (i: ReadinessInput) => badgeReadiness(i, NOW).blockers.map((b) => b.id);

describe("Ready to buy readiness", () => {
  it("is eligible when everything is in place", () => {
    const r = badgeReadiness(base(), NOW);
    expect(r.eligible).toBe(true);
    expect(r.blockers).toEqual([]);
    expect(r.progress.ready).toBe(6);
  });

  it("needs a verified seller", () => {
    expect(ids(base({ sellerVerified: false }))).toEqual(["identity"]);
  });

  it("cannot qualify while ownership is unconfirmed", () => {
    expect(ids(base({ ownership: "unknown" }))).toContain("ownership");
  });

  it("needs the weathertightness disclosure", () => {
    expect(ids(base({ weathertightnessDisclosed: false }))).toEqual(["weathertightness"]);
  });

  it("names each missing essential document", () => {
    const docs = essentials().filter((x) => x.doc_type !== "building_report" && x.doc_kind !== "pir");
    expect(ids(base({ docs }))).toEqual(["building_report", "pir"]);
  });

  it("does not count a document without its privacy review", () => {
    const docs = [...essentials().filter((x) => x.doc_type !== "lim"), d("lim", null, { privacy_status: "not_reviewed" })];
    expect(ids(base({ docs }))).toEqual(["lim"]);
  });

  it("does not count a document set to Only me", () => {
    const docs = [...essentials().filter((x) => x.doc_type !== "title"), d("title", null, { visibility: "private" })];
    expect(ids(base({ docs }))).toEqual(["title"]);
  });

  it("applies the age limits (title 90 days, disclosure 30 days)", () => {
    const docs = [
      ...essentials().filter((x) => x.doc_type !== "title" && x.doc_kind !== "seller_disclosure"),
      d("title", null, { issued_on: "2026-09-01" }),
      d("other", "seller_disclosure", { issued_on: "2026-11-01" }),
    ];
    expect(ids(base({ docs }))).toEqual(["title", "seller_disclosure"]);
  });

  it("does not age the chattels schedule", () => {
    const docs = [...essentials().filter((x) => x.doc_kind !== "chattels_schedule"), d("other", "chattels_schedule", { issued_on: null })];
    expect(badgeReadiness(base({ docs }), NOW).eligible).toBe(true);
  });

  it("does not need a building report for a bare section", () => {
    const docs = essentials().filter((x) => x.doc_type !== "building_report");
    expect(buildingReportExempt("section")).toBe(true);
    expect(buildingReportExempt("house")).toBe(false);
    expect(badgeReadiness(base({ docs, propertyType: "section" }), NOW).eligible).toBe(true);
    expect(ids(base({ docs, propertyType: "lifestyle" }))).toEqual(["building_report"]);
  });

  it("adds cross-lease documents", () => {
    expect(ids(base({ ownership: "cross_lease" }))).toEqual(["cross_lease_agreement", "flats_plan"]);
  });

  it("adds the five unit title documents", () => {
    expect(ids(base({ ownership: "unit_title" }))).toEqual(["unit_plan", "utd_disclosure", "body_corp_rules", "body_corp_levies", "ltmp"]);
  });

  it("adds the lease for leasehold", () => {
    expect(ids(base({ ownership: "leasehold" }))).toEqual(["lease_agreement"]);
  });

  it("lists blockers in a steady order: seller, ownership, disclosure, then documents", () => {
    const r = ids({ docs: [], ownership: "unknown", propertyType: "house", weathertightnessDisclosed: false, sellerVerified: false });
    expect(r.slice(0, 3)).toEqual(["identity", "ownership", "weathertightness"]);
    expect(r.length).toBe(9);
  });

  it("states what the badge does not mean", () => {
    expect(BADGE_DISCLAIMER).toContain("does not certify");
  });
});
