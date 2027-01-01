import { describe, expect, it } from "vitest";
import { gatedByAddress, type GatingDoc } from "./gating";

const doc = (over: Partial<GatingDoc> & { id: string; doc_type: string }): GatingDoc => ({
  visibility: "verified_buyers", privacy_status: "seller_reviewed", reveals_address: true, requires_seller_approval: false, ...over,
});

describe("documents gated by a hidden address", () => {
  it("counts a reviewed, shared document that shows the address, when the listing hides it", () => {
    expect(gatedByAddress([doc({ id: "1", doc_type: "lim" })], true)).toEqual([{ id: "1", label: "LIM report" }]);
  });
  it("counts nothing when the listing shows its address", () => {
    expect(gatedByAddress([doc({ id: "1", doc_type: "lim" })], false)).toEqual([]);
  });
  it("leaves out a copy with the address removed", () => {
    expect(gatedByAddress([doc({ id: "1", doc_type: "lim", reveals_address: false })], true)).toEqual([]);
  });
  it("treats an unknown answer as showing the address", () => {
    expect(gatedByAddress([doc({ id: "1", doc_type: "lim", reveals_address: null })], true).length).toBe(1);
  });
  it("leaves out documents the seller chose to control themselves", () => {
    expect(gatedByAddress([doc({ id: "1", doc_type: "lim", requires_seller_approval: true })], true)).toEqual([]);
  });
  it("leaves out documents that are private or not yet reviewed", () => {
    expect(gatedByAddress([doc({ id: "1", doc_type: "lim", visibility: "private" }), doc({ id: "2", doc_type: "title", privacy_status: "not_reviewed" })], true)).toEqual([]);
  });
  it("names each kind of document and sorts them", () => {
    const r = gatedByAddress([doc({ id: "2", doc_type: "title" }), doc({ id: "1", doc_type: "lim" }), doc({ id: "3", doc_type: "other", doc_kind: "pir" })], true);
    expect(r.map((x) => x.label)).toEqual(["LIM report", "Property information report or council property file", "Record of title"]);
  });
  it("falls back to a plain label for an unknown kind", () => {
    expect(gatedByAddress([doc({ id: "1", doc_type: "other", doc_kind: "mystery" })], true)[0].label).toBe("Other supporting document");
  });
});
