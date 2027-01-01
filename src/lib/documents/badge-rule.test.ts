import { describe, expect, it } from "vitest";
import { badgeReadiness, type AddressRuleInput } from "./badge-rule";
import type { GatingDoc } from "./gating";

const NOW = new Date("2027-01-10T00:00:00Z");
let n = 0;
const d = (doc_type: string, doc_kind: string | null = null, over: Partial<GatingDoc> = {}): GatingDoc => ({
  id: "d" + ++n,
  doc_type,
  doc_kind,
  visibility: "verified_buyers",
  privacy_status: "seller_reviewed",
  issued_on: "2026-12-28",
  reveals_address: false,
  requires_seller_approval: false,
  ...over,
});
const essentials = (over: Partial<GatingDoc> = {}): GatingDoc[] => [
  d("lim", null, over), d("title", null, over), d("building_report", null, over),
  d("other", "pir", over), d("other", "seller_disclosure", over), d("other", "chattels_schedule", over),
];
const input = (over: Partial<AddressRuleInput> = {}): AddressRuleInput => ({
  docs: essentials(), ownership: "freehold", propertyType: "house", weathertightnessDisclosed: true, sellerVerified: true, addressMasked: true, ...over,
});
const ids = (i: AddressRuleInput) => badgeReadiness(i, NOW).blockers.map((b) => b.id);

describe("documents that show a hidden address", () => {
  it("everything is fine when every document has the address removed", () => {
    const r = badgeReadiness(input(), NOW);
    expect(r.eligible).toBe(true);
    expect(r.approvalNotes).toEqual([]);
  });
  it("a document that shows the address blocks the badge when the address is hidden", () => {
    const docs = [...essentials().filter((x) => x.doc_type !== "lim"), d("lim", null, { reveals_address: true })];
    const r = badgeReadiness(input({ docs }), NOW);
    expect(r.eligible).toBe(false);
    expect(ids(input({ docs }))).toEqual(["address:lim"]);
    expect(r.blockers[0].label).toBe("LIM report shows your street address");
    expect(r.blockers[0].action).toContain("address removed from the file itself");
  });
  it("it is fine when the listing shows its address", () => {
    const docs = essentials({ reveals_address: true });
    expect(badgeReadiness(input({ docs, addressMasked: false }), NOW).eligible).toBe(true);
  });
  it("an unanswered address question counts as showing the address", () => {
    const docs = [...essentials().filter((x) => x.doc_type !== "title"), d("title", null, { reveals_address: null })];
    expect(ids(input({ docs }))).toEqual(["address:title"]);
  });
  it("treats a missing address setting as hidden, as the database does", () => {
    const docs = [...essentials().filter((x) => x.doc_type !== "lim"), d("lim", null, { reveals_address: true })];
    const { addressMasked, ...noMask } = input({ docs });
    void addressMasked;
    expect(badgeReadiness(noMask, NOW).eligible).toBe(false);
  });
});

describe("documents the seller chose to control", () => {
  it("still count, and the seller is told buyers must ask first", () => {
    const docs = [...essentials().filter((x) => x.doc_type !== "lim"), d("lim", null, { reveals_address: true, requires_seller_approval: true })];
    const r = badgeReadiness(input({ docs }), NOW);
    expect(r.eligible).toBe(true);
    expect(r.approvalNotes).toEqual(["LIM report"]);
  });
  it("count when the address is showing too, with the same note", () => {
    const docs = [...essentials().filter((x) => x.doc_type !== "title"), d("title", null, { reveals_address: true, requires_seller_approval: true })];
    const r = badgeReadiness(input({ docs, addressMasked: false }), NOW);
    expect(r.eligible).toBe(true);
    expect(r.approvalNotes).toEqual(["Record of title"]);
  });
  it("no note when another copy is free to download", () => {
    const docs = [...essentials(), d("lim", null, { reveals_address: true, requires_seller_approval: true })];
    expect(badgeReadiness(input({ docs }), NOW).approvalNotes).toEqual([]);
  });
  it("lists every required document that depends on approval", () => {
    const docs = essentials({ reveals_address: true, requires_seller_approval: true });
    const r = badgeReadiness(input({ docs }), NOW);
    expect(r.eligible).toBe(true);
    expect(r.approvalNotes.length).toBe(6);
  });
});

describe("other rules are unchanged", () => {
  it("a missing document is still reported by the ordinary check, not as an address problem", () => {
    const docs = essentials().filter((x) => x.doc_type !== "building_report");
    expect(ids(input({ docs }))).toEqual(["building_report"]);
  });
  it("a document that is out of date is not also reported as an address problem", () => {
    const docs = [...essentials().filter((x) => x.doc_type !== "title"), d("title", null, { reveals_address: true, issued_on: "2026-01-01" })];
    expect(ids(input({ docs }))).toEqual(["title"]);
  });
  it("a document set to Only me is not also reported as an address problem", () => {
    const docs = [...essentials().filter((x) => x.doc_type !== "lim"), d("lim", null, { reveals_address: true, visibility: "private" })];
    expect(ids(input({ docs }))).toEqual(["lim"]);
  });
  it("a bare section needs no building report, even if that report shows the address", () => {
    const docs = [...essentials().filter((x) => x.doc_type !== "building_report"), d("building_report", null, { reveals_address: true })];
    expect(badgeReadiness(input({ docs, propertyType: "section" }), NOW).eligible).toBe(true);
  });
  it("keeps the order: seller, ownership, disclosure, documents, then address", () => {
    const docs = [...essentials().filter((x) => x.doc_type !== "lim" && x.doc_type !== "title"), d("lim", null, { reveals_address: true })];
    const r = ids(input({ docs, sellerVerified: false, weathertightnessDisclosed: false }));
    expect(r).toEqual(["identity", "weathertightness", "title", "address:lim"]);
  });
  it("applies to the extra documents for unit title and cross-lease", () => {
    const unit = ["unit_plan", "utd_disclosure", "body_corp_rules", "body_corp_levies", "ltmp"].map((k) => d("other", k));
    expect(badgeReadiness(input({ docs: [...essentials(), ...unit], ownership: "unit_title" }), NOW).eligible).toBe(true);
    const gated = [...essentials(), ...unit.slice(1), d("other", "unit_plan", { reveals_address: true })];
    expect(ids(input({ docs: gated, ownership: "unit_title" }))).toEqual(["address:unit_plan"]);
  });
  it("blocker ids are unique", () => {
    const docs = essentials({ reveals_address: true });
    const r = ids(input({ docs }));
    expect(new Set(r).size).toBe(r.length);
    expect(r.length).toBe(6);
  });
});

// A transcription of the database rule for ONE required document, used to check the two agree.
type Row = { reviewed: boolean; visibility: string; reveals: boolean | null; requires: boolean | null; age: number };
function databaseAllows(rows: Row[], masked: boolean, maxAge: number): boolean {
  return rows.some(
    (r) =>
      r.reviewed && r.visibility !== "private" &&
      (!masked || r.reveals === false || r.requires === true) &&
      r.age <= maxAge,
  );
}

describe("agrees with the database rule", () => {
  const bools = [true, false];
  const reveals: (boolean | null)[] = [true, false, null];
  const requires: (boolean | null)[] = [true, false, null];
  const vis = ["verified_buyers", "private", "public"];
  const ages = [10, 200];

  it("for every combination of one LIM document", () => {
    let checked = 0;
    for (const masked of bools) for (const reviewed of bools) for (const v of vis) for (const rv of reveals) for (const rq of requires) for (const age of ages) {
      const issued = new Date(NOW.getTime() - age * 86_400_000).toISOString().slice(0, 10);
      const lim = d("lim", null, { privacy_status: reviewed ? "seller_reviewed" : "not_reviewed", visibility: v, reveals_address: rv, requires_seller_approval: rq, issued_on: issued });
      const docs = [...essentials().filter((x) => x.doc_type !== "lim"), lim];
      const expected = databaseAllows([{ reviewed, visibility: v, reveals: rv, requires: rq, age }], masked, 180);
      const got = badgeReadiness(input({ docs, addressMasked: masked }), NOW).eligible;
      expect(got).toBe(expected);
      checked++;
    }
    expect(checked).toBe(2 * 2 * 3 * 3 * 3 * 2);
  });
  it("when there are two copies, one open and one not", () => {
    for (const masked of bools) for (const rv of reveals) for (const rq of requires) {
      const open = d("lim", null, { reveals_address: false, requires_seller_approval: false });
      const other = d("lim", null, { reveals_address: rv, requires_seller_approval: rq });
      const docs = [...essentials().filter((x) => x.doc_type !== "lim"), open, other];
      expect(badgeReadiness(input({ docs, addressMasked: masked }), NOW).eligible).toBe(true);
    }
  });
});
