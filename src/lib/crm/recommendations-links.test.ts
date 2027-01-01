import { describe, expect, it } from "vitest";
import { buildListingRecs, type Facts, type ListingInput, type ReadinessInfo, type Rec } from "./recommendations";
import type { Signal } from "./interest";

const NOW = new Date("2027-01-15T00:00:00Z");
const H = 3_600_000;
const D = 86_400_000;
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();

const facts = (over: Partial<Facts> = {}): Facts => ({
  unanswered_native: [], unanswered_external: [], seller_last_message: [], recent_attended: [], offers: [],
  upcoming_sessions: 1, pending_requests: 0, views_14d: 20, enquiries_14d: 3, enquiries_total: 5, attended_30d: 1, offers_total: 0, photos: 10, ...over,
});
const ready: ReadinessInfo = { eligible: true, blockers: [], items: [] };
const input = (over: Partial<ListingInput> = {}): ListingInput => ({
  id: "L1", title: "12 Queen Street", status: "live", packTier: "starter", publishedAt: ago(5 * D), readyToBuy: true,
  readiness: ready, facts: facts(), buyers: [], names: { b1: "Sarah", e1: "James" }, ...over,
});
const build = (over: Partial<ListingInput> = {}) => buildListingRecs(input(over), NOW);
const keys = (r: Rec[]) => r.map((x) => x.key);
const find = (r: Rec[], k: string) => r.find((x) => x.key === k);
const sig = (signal: string, msAgo: number, over: Partial<Signal> = {}): Signal => ({ contact_id: "b1", signal, happened_at: ago(msAgo), label: null, state: null, is_counter: null, ...over });
const link = [{ nativeId: "b1", externalId: "e1" }];

describe("replies sent through the other channel", () => {
  const waitingNative = facts({ unanswered_native: [{ contact_id: "b1", since: ago(3 * H) }] });

  it("still shows a waiting message when nothing links the two contacts", () => {
    expect(keys(build({ facts: waitingNative, externalReplies: [{ contact_id: "e1", at: ago(H) }] }))).toContain("buyer_unanswered:native:b1");
  });
  it("a reply by email to the same person counts as a reply", () => {
    expect(keys(build({ facts: waitingNative, links: link, externalReplies: [{ contact_id: "e1", at: ago(H) }] }))).not.toContain("buyer_unanswered:native:b1");
  });
  it("an email reply sent before the message does not count", () => {
    expect(keys(build({ facts: waitingNative, links: link, externalReplies: [{ contact_id: "e1", at: ago(5 * H) }] }))).toContain("buyer_unanswered:native:b1");
  });
  it("a link to a different email contact does not count", () => {
    const other = [{ nativeId: "b1", externalId: "e9" }];
    expect(keys(build({ facts: waitingNative, links: other, externalReplies: [{ contact_id: "e1", at: ago(H) }] }))).toContain("buyer_unanswered:native:b1");
  });
  it("a reply in VendorHub counts as a reply to the linked email contact", () => {
    const f = facts({ unanswered_external: [{ contact_id: "e1", since: ago(3 * H) }], seller_last_message: [{ contact_id: "b1", at: ago(H) }] });
    expect(keys(build({ facts: f }))).toContain("buyer_unanswered:external:e1");
    expect(keys(build({ facts: f, links: link }))).not.toContain("buyer_unanswered:external:e1");
  });
  it("an email reply means there is no need to follow up after a viewing", () => {
    const f = facts({ recent_attended: [{ contact_id: "b1", at: ago(2 * D) }] });
    expect(keys(build({ facts: f }))).toContain("viewing_followup:b1");
    expect(keys(build({ facts: f, links: link, externalReplies: [{ contact_id: "e1", at: ago(D) }] }))).not.toContain("viewing_followup:b1");
  });
  it("uses the most recent reply from any channel", () => {
    const f = facts({ unanswered_native: [{ contact_id: "b1", since: ago(3 * H) }], seller_last_message: [{ contact_id: "b1", at: ago(10 * H) }] });
    const r = build({ facts: f, links: link, externalReplies: [{ contact_id: "e1", at: ago(20 * H) }, { contact_id: "e1", at: ago(H) }] });
    expect(keys(r)).not.toContain("buyer_unanswered:native:b1");
  });
});

describe("what the suggestion says about a linked person", () => {
  const waiting = facts({ unanswered_external: [{ contact_id: "e1", since: ago(3 * H) }] });
  const coldSignals = [sig("message", 2 * D), sig("document", 2 * D, { label: "lim" }), sig("document", 2 * D, { label: "title" })];

  it("names the registered buyer and their level", () => {
    const x = find(build({ facts: waiting, links: link, buyers: [{ contactId: "b1", signals: coldSignals, overrideActive: false }] }), "buyer_unanswered:external:e1");
    expect(x?.evidence).toEqual([
      "Their last email has had no reply for 3 hours",
      "You confirmed this is the same person as Sarah, a registered buyer",
      "Their level as a registered buyer is Cold",
    ]);
  });
  it("leaves out the level when the buyer has done nothing that counts", () => {
    const x = find(build({ facts: waiting, links: link, buyers: [{ contactId: "b1", signals: [], overrideActive: false }] }), "buyer_unanswered:external:e1");
    expect(x?.evidence.length).toBe(2);
  });
  it("adds nothing when the contacts are not linked", () => {
    const x = find(build({ facts: waiting, buyers: [{ contactId: "b1", signals: coldSignals, overrideActive: false }] }), "buyer_unanswered:external:e1");
    expect(x?.evidence).toEqual(["Their last email has had no reply for 3 hours"]);
  });
});

describe("documents that need approval because the address is hidden", () => {
  const docs = [{ id: "aaaaaaaa-1", label: "LIM report" }, { id: "bbbbbbbb-2", label: "Record of title" }];

  it("is a high item on a live listing", () => {
    const x = find(build({ gatedDocuments: docs }), "doc_address_gated");
    expect(x?.priority).toBe("high");
    expect(x?.category).toBe("property");
    expect(x?.title).toBe("2 documents need your approval before buyers can download them");
    expect(x?.href).toBe("/account/listings/L1/information-pack");
    expect(x?.evidence).toEqual(["Your listing hides its street address", "LIM report shows the street address", "Record of title shows the street address"]);
  });
  it("uses the singular for one document", () => {
    expect(find(build({ gatedDocuments: [docs[0]] }), "doc_address_gated")?.title).toBe("1 document needs your approval before buyers can download it");
  });
  it("is only a medium item before the listing is live", () => {
    expect(find(build({ status: "draft", gatedDocuments: docs }), "doc_address_gated")?.priority).toBe("medium");
  });
  it("does not appear when no document is affected, or when the field is left out", () => {
    expect(keys(build({ gatedDocuments: [] }))).not.toContain("doc_address_gated");
    expect(keys(build())).not.toContain("doc_address_gated");
  });
  it("never appears once the listing has sold or been withdrawn", () => {
    for (const status of ["sold", "withdrawn"]) expect(build({ status, gatedDocuments: docs })).toEqual([]);
  });
  it("lists at most six documents and says how many more", () => {
    const many = Array.from({ length: 9 }, (_, i) => ({ id: `id${i}xxxxxxxx`, label: `Doc ${i}` }));
    const x = find(build({ gatedDocuments: many }), "doc_address_gated");
    expect(x?.evidence.length).toBe(8);
    expect(x?.evidence[7]).toBe("and 3 more");
  });
  it("comes back when the set of documents changes, and always fits the saved-choice limit", () => {
    const a = find(build({ gatedDocuments: [docs[0]] }), "doc_address_gated") as Rec;
    const b = find(build({ gatedDocuments: docs }), "doc_address_gated") as Rec;
    expect(a.fingerprint).not.toBe(b.fingerprint);
    const many = Array.from({ length: 20 }, (_, i) => ({ id: `${i}`.padStart(8, "0") + "-uuid", label: `Doc ${i}` }));
    expect((find(build({ gatedDocuments: many }), "doc_address_gated") as Rec).fingerprint.length).toBeLessThan(200);
  });
  it("has a unique key beside all the other suggestions", () => {
    const r = build({ gatedDocuments: docs, facts: facts({ photos: 1, unanswered_native: [{ contact_id: "b1", since: ago(H) }] }) });
    expect(new Set(keys(r)).size).toBe(r.length);
  });
});
