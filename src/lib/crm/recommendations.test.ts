import { describe, expect, it } from "vitest";
import {
  ADVANCED_TIERS,
  applyStates,
  buildListingRecs,
  countByPriority,
  daysUntilExpiry,
  normaliseFacts,
  sortRecs,
  waitText,
  type Facts,
  type ListingInput,
  type ReadinessInfo,
  type Rec,
  type RecState,
} from "./recommendations";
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
const keys = (r: Rec[]) => r.map((x) => x.key);
const find = (r: Rec[], k: string) => r.find((x) => x.key === k);
const sig = (signal: string, msAgo: number, over: Partial<Signal> = {}): Signal => ({ contact_id: "b1", signal, happened_at: ago(msAgo), label: null, state: null, is_counter: null, ...over });
const offerFact = (over: Record<string, unknown> = {}) => ({ id: "o1", buyer_id: "b1", status: "submitted", expires_at: null, proposed_by: "buyer", created_at: ago(D), amount: 925000, unconditional_at: null, fell_through_at: null, is_counter: false, ...over });
const build = (over: Partial<ListingInput> = {}) => buildListingRecs(input(over), NOW);

describe("facts from the database", () => {
  it("turns missing or odd values into zeros and empty lists", () => {
    const f = normaliseFacts(null);
    expect(f.offers).toEqual([]);
    expect(f.photos).toBe(0);
    expect(normaliseFacts({ photos: "7", views_14d: "x", unanswered_native: [{ contact_id: "a" }, { contact_id: "b", since: "2027-01-01T00:00:00Z" }] }).photos).toBe(7);
    expect(normaliseFacts({ views_14d: "x" }).views_14d).toBe(0);
    expect(normaliseFacts({ unanswered_native: [{ contact_id: "a" }, { contact_id: "b", since: "2027-01-01T00:00:00Z" }] }).unanswered_native.length).toBe(1);
  });
  it("reads offers", () => {
    const f = normaliseFacts({ offers: [{ id: "o", buyer_id: "b", status: "submitted", amount: "900000", proposed_by: "buyer", is_counter: true }, { buyer_id: "x" }] });
    expect(f.offers.length).toBe(1);
    expect(f.offers[0].amount).toBe(900000);
    expect(f.offers[0].is_counter).toBe(true);
  });
});

describe("listings that have ended", () => {
  it("gets no recommendations once sold or withdrawn", () => {
    for (const status of ["sold", "withdrawn"]) expect(build({ status, facts: facts({ photos: 0 }) })).toEqual([]);
  });
});

describe("offers", () => {
  it("an offer waiting for the seller is urgent", () => {
    const r = build({ facts: facts({ offers: [offerFact()] }) });
    const x = find(r, "offer_review:o1");
    expect(x?.priority).toBe("urgent");
    expect(x?.title).toBe("Review the offer from Sarah");
    expect(x?.detail).toBe("$925,000.");
  });
  it("says when an offer expires soon", () => {
    const soon = find(build({ facts: facts({ offers: [offerFact({ expires_at: ago(-5 * H) })] }) }), "offer_review:o1");
    expect(soon?.priority).toBe("urgent");
    expect(soon?.detail).toBe("$925,000. It expires in 5 hours.");
    const later = find(build({ facts: facts({ offers: [offerFact({ expires_at: ago(-3 * D) })] }) }), "offer_review:o1");
    expect(later?.detail).toBe("$925,000. It expires in 3 days.");
  });
  it("an offer past its expiry is no longer urgent", () => {
    const x = find(build({ facts: facts({ offers: [offerFact({ expires_at: ago(2 * H) })] }) }), "offer_review:o1");
    expect(x?.priority).toBe("high");
    expect(x?.detail).toContain("passed its expiry time");
  });
  it("a counter-offer waiting on the buyer is a high item", () => {
    const x = find(build({ facts: facts({ offers: [offerFact({ proposed_by: "seller", is_counter: true })] }) }), "offer_waiting:o1");
    expect(x?.priority).toBe("high");
    expect(x?.title).toBe("Waiting for Sarah to answer your counter-offer");
  });
  it("an accepted offer points to the lawyer, without legal advice", () => {
    const x = find(build({ status: "under_offer", facts: facts({ offers: [offerFact({ status: "accepted" })] }) }), "offer_accepted:o1");
    expect(x?.priority).toBe("high");
    expect(x?.detail).toContain("Speak to your lawyer");
  });
  it("nothing once the sale is unconditional", () => {
    expect(keys(build({ status: "under_offer", facts: facts({ offers: [offerFact({ status: "accepted", unconditional_at: ago(D) })] }) }))).not.toContain("offer_accepted:o1");
  });
  it("suggests re-engaging buyers after a sale falls through, only while the listing is live", () => {
    const o = offerFact({ status: "withdrawn", fell_through_at: ago(3 * D) });
    const x = find(build({ facts: facts({ offers: [o] }), buyers: [{ contactId: "b2", signals: [sig("message", D, { contact_id: "b2" })], overrideActive: false }] }), "offer_fell_through");
    expect(x?.priority).toBe("high");
    expect(x?.evidence).toEqual(["An accepted offer fell through 3 days ago", "1 other registered buyer has contacted you"]);
    expect(keys(build({ status: "under_offer", facts: facts({ offers: [o] }) }))).not.toContain("offer_fell_through");
    expect(keys(build({ facts: facts({ offers: [{ ...o, fell_through_at: ago(20 * D) }] }) }))).not.toContain("offer_fell_through");
  });
});

describe("messages waiting for a reply", () => {
  it("a new message is high, and says how long it has waited", () => {
    const x = find(build({ facts: facts({ unanswered_native: [{ contact_id: "b1", since: ago(3 * H) }] }) }), "buyer_unanswered:native:b1");
    expect(x?.priority).toBe("high");
    expect(x?.title).toBe("New message from Sarah");
    expect(x?.detail).toBe("Waiting 3 hours.");
  });
  it("after 24 hours the wording changes", () => {
    const x = find(build({ facts: facts({ unanswered_native: [{ contact_id: "b1", since: ago(26 * H) }] }) }), "buyer_unanswered:native:b1");
    expect(x?.title).toBe("Sarah is still waiting for a reply");
    expect(x?.detail).toBe("Waiting 26 hours.");
  });
  it("email enquiries link to the email conversation", () => {
    const x = find(build({ facts: facts({ unanswered_external: [{ contact_id: "e1", since: ago(2 * H) }] }) }), "buyer_unanswered:external:e1");
    expect(x?.href).toBe("/account/messages/external/e1");
    expect(x?.title).toBe("New email enquiry from James");
  });
  it("the wording for waiting times", () => {
    expect([0.5, 1, 5, 47, 48, 100].map(waitText)).toEqual(["less than an hour", "1 hour", "5 hours", "47 hours", "2 days", "4 days"]);
  });
});

describe("buyer follow-ups", () => {
  it("suggests following up after a viewing the seller has not followed up", () => {
    const x = find(build({ facts: facts({ recent_attended: [{ contact_id: "b1", at: ago(D) }] }) }), "viewing_followup:b1");
    expect(x?.priority).toBe("high");
    expect(x?.evidence[0]).toBe("They attended a viewing yesterday");
  });
  it("does not once the seller has messaged them since", () => {
    const f = facts({ recent_attended: [{ contact_id: "b1", at: ago(2 * D) }], seller_last_message: [{ contact_id: "b1", at: ago(D) }] });
    expect(keys(build({ facts: f }))).not.toContain("viewing_followup:b1");
  });
  it("offers another time after a missed viewing, unless they booked again", () => {
    const missed = sig("viewing", 2 * D, { label: "open_home", state: "missed" });
    const b = { contactId: "b1", signals: [missed], overrideActive: false };
    expect(find(build({ buyers: [b] }), "viewing_missed:b1")?.priority).toBe("low");
    const again = sig("viewing", D, { label: "open_home", state: "upcoming" });
    expect(keys(build({ buyers: [{ ...b, signals: [missed, again] }] }))).not.toContain("viewing_missed:b1");
  });
  it("flags a buyer whose activity makes them hot", () => {
    const signals = [sig("message", 2 * D), sig("message", 2 * D - H), sig("message", 2 * D - 2 * H), sig("document", 2 * D, { label: "lim" }), sig("document", 2 * D, { label: "building_report" }), sig("document", 2 * D, { label: "title" }), sig("document", 2 * D, { label: "pir" }), sig("viewing", 2 * D, { label: "private", state: "attended" }), sig("viewing_request", 3 * D, { state: "confirmed" })];
    const x = find(build({ buyers: [{ contactId: "b1", signals, overrideActive: false }] }), "buyer_hot:b1");
    expect(x?.priority).toBe("high");
    expect(x?.title).toBe("Contact Sarah: strong interest");
  });
  it("does not when the seller has set the level themselves", () => {
    const signals = [sig("message", 2 * D), sig("message", 2 * D - H), sig("message", 2 * D - 2 * H), sig("document", 2 * D, { label: "lim" }), sig("document", 2 * D, { label: "building_report" }), sig("document", 2 * D, { label: "title" }), sig("document", 2 * D, { label: "pir" }), sig("viewing", 2 * D, { label: "private", state: "attended" }), sig("viewing_request", 3 * D, { state: "confirmed" })];
    expect(keys(build({ buyers: [{ contactId: "b1", signals, overrideActive: true }] }))).not.toContain("buyer_hot:b1");
  });
  it("notices the LIM and building report being opened, until the seller replies", () => {
    const signals = [sig("document", 3 * D, { label: "lim" }), sig("document", 2 * D, { label: "building_report" })];
    const b = { contactId: "b1", signals, overrideActive: false };
    expect(find(build({ buyers: [b] }), "buyer_due_diligence:b1")?.priority).toBe("medium");
    const replied = facts({ seller_last_message: [{ contact_id: "b1", at: ago(D) }] });
    expect(keys(build({ buyers: [b], facts: replied }))).not.toContain("buyer_due_diligence:b1");
  });
  it("notices the draft sale agreement being opened", () => {
    const x = find(build({ buyers: [{ contactId: "b1", signals: [sig("document", D, { label: "draft_sale_agreement" })], overrideActive: false }] }), "buyer_agreement:b1");
    expect(x?.priority).toBe("high");
  });
  it("notices repeat viewings with no offer", () => {
    const signals = [sig("viewing", 5 * D, { label: "open_home", state: "attended" }), sig("viewing", 2 * D, { label: "private", state: "attended" })];
    const x = find(build({ buyers: [{ contactId: "b1", signals, overrideActive: false }] }), "buyer_repeat_viewings:b1");
    expect(x?.title).toBe("Sarah has been to 2 viewings");
  });
  it("suggests reconnecting with a buyer who was interested and has gone quiet", () => {
    const signals = [sig("message", 20 * D), sig("document", 20 * D, { label: "lim" }), sig("document", 20 * D, { label: "title" }), sig("viewing", 20 * D, { label: "open_home", state: "attended" })];
    const x = find(build({ buyers: [{ contactId: "b1", signals, overrideActive: false }] }), "buyer_quiet:b1");
    expect(x?.priority).toBe("medium");
    expect(x?.detail).toBe("They showed real interest but have been quiet for 20 days.");
    expect(keys(build({ buyers: [{ contactId: "b1", signals: [sig("message", 20 * D)], overrideActive: false }] }))).not.toContain("buyer_quiet:b1");
  });
  it("leaves buyers with an active offer to the offer rules", () => {
    const signals = [sig("offer", D, { state: "submitted" }), sig("document", D, { label: "draft_sale_agreement" })];
    const r = keys(build({ buyers: [{ contactId: "b1", signals, overrideActive: false }] }));
    expect(r).not.toContain("buyer_agreement:b1");
    expect(r).not.toContain("buyer_hot:b1");
  });
  it("shows at most two suggestions for one buyer", () => {
    const signals = [sig("message", 2 * D), sig("document", 2 * D, { label: "lim" }), sig("document", 2 * D, { label: "building_report" }), sig("document", 2 * D, { label: "draft_sale_agreement" }),
      sig("viewing", 6 * D, { label: "open_home", state: "attended" }), sig("viewing", 2 * D, { label: "private", state: "attended" })];
    const r = build({ buyers: [{ contactId: "b1", signals, overrideActive: false }] }).filter((x) => x.key.endsWith(":b1"));
    expect(r.length).toBe(2);
  });
  it("makes no buyer suggestions for a listing that is not on the market", () => {
    const f = facts({ unanswered_native: [{ contact_id: "b1", since: ago(30 * H) }] });
    expect(build({ status: "draft", facts: f }).some((x) => x.category === "buyers")).toBe(false);
  });
});

describe("property readiness", () => {
  const item = (id: string, label: string, status: string, over: Record<string, unknown> = {}) => ({ id, label, status, action: `Do ${id}`, maxAgeDays: null, latestIssuedOn: null, ...over });
  const info = (items: ReturnType<typeof item>[], extra: ReadinessInfo["blockers"] = []): ReadinessInfo => ({
    eligible: false, items,
    blockers: [...items.filter((i) => i.status !== "ready").map((i) => ({ id: i.id, label: i.label, action: i.action })), ...extra],
  });

  it("asks for a missing LIM or title individually, as high items", () => {
    const r = build({ status: "draft", readiness: info([item("lim", "LIM report", "missing"), item("title", "Record of title", "missing")]) });
    expect(find(r, "doc_missing:lim")?.priority).toBe("high");
    expect(find(r, "doc_missing:title")?.title).toBe("Add your Record of title");
  });
  it("asks to replace an out-of-date document, and to finish a privacy review", () => {
    const r = build({ readiness: info([item("lim", "LIM report", "out_of_date"), item("pir", "Council property file", "needs_review")]) });
    expect(find(r, "doc_out_of_date:lim")?.title).toBe("Replace your out-of-date LIM report");
    expect(find(r, "doc_needs_review:pir")?.priority).toBe("high");
  });
  it("groups everything else into one medium item so a new listing is not swamped", () => {
    const r = build({ status: "draft", readiness: info([item("lim", "LIM report", "missing"), item("building_report", "Building report", "missing"), item("pir", "Council property file", "missing"), item("chattels_schedule", "Chattels", "missing")], [{ id: "ownership", label: "Ownership confirmed", action: "Choose how it is owned." }]) });
    const g = find(r, "pack_incomplete");
    expect(g?.priority).toBe("medium");
    expect(g?.title).toBe("Finish your information pack (4 things left)");
    expect(g?.evidence.length).toBe(4);
    expect(r.filter((x) => x.category === "property").length).toBe(2);
  });
  it("warns 30 days before a document reaches its age limit", () => {
    const r = build({ readiness: { eligible: true, blockers: [], items: [item("lim", "LIM report", "ready", { maxAgeDays: 180, latestIssuedOn: "2026-07-28" })] } });
    expect(find(r, "doc_expiring:lim")?.title).toBe("Your LIM report reaches its age limit in 9 days");
    const far = build({ readiness: { eligible: true, blockers: [], items: [item("lim", "LIM report", "ready", { maxAgeDays: 180, latestIssuedOn: "2026-12-20" })] } });
    expect(keys(far)).not.toContain("doc_expiring:lim");
  });
  it("counts days to expiry", () => {
    expect(daysUntilExpiry(180, "2026-07-22", NOW)).toBe(3);
    expect(daysUntilExpiry(180, "2026-07-19", NOW)).toBe(0);
    expect(daysUntilExpiry(180, "2026-07-05", NOW)).toBe(-14);
    expect(daysUntilExpiry(null, "2026-07-01", NOW)).toBeNull();
    expect(daysUntilExpiry(180, null, NOW)).toBeNull();
    expect(daysUntilExpiry(180, "garbage", NOW)).toBeNull();
  });
  it("celebrates the badge once it is showing", () => {
    expect(find(build(), "badge_active")?.priority).toBe("positive");
    expect(keys(build({ readyToBuy: false }))).not.toContain("badge_active");
    expect(keys(build({ status: "draft" }))).not.toContain("badge_active");
  });
});

describe("listing performance", () => {
  it("suggests a viewing session once a listing has been live a few days", () => {
    expect(find(build({ facts: facts({ upcoming_sessions: 0 }) }), "no_open_home")?.priority).toBe("medium");
    expect(keys(build({ publishedAt: ago(D), facts: facts({ upcoming_sessions: 0 }) }))).not.toContain("no_open_home");
    expect(keys(build({ facts: facts({ upcoming_sessions: 2 }) }))).not.toContain("no_open_home");
  });
  it("suggests more photos for every pack", () => {
    expect(find(build({ facts: facts({ photos: 4 }) }), "few_photos")?.detail).toBe("Your listing has 4 photos. More photos give buyers more to go on.");
    expect(keys(build({ facts: facts({ photos: 6 }) }))).not.toContain("few_photos");
  });
  const quiet = facts({ enquiries_total: 0, enquiries_14d: 0, views_14d: 10 });
  it("only Pro and Elite get the marketing performance suggestions", () => {
    expect(ADVANCED_TIERS).toEqual(["pro", "elite"]);
    const day = { publishedAt: ago(16 * D) };
    expect(keys(build({ ...day, facts: quiet }))).not.toContain("no_enquiries");
    const pro = find(build({ ...day, packTier: "pro", facts: quiet }), "no_enquiries");
    expect(pro?.advanced).toBe(true);
    expect(pro?.title).toBe("No enquiries yet after 16 days");
    expect(keys(build({ ...day, packTier: "elite", facts: quiet }))).toContain("no_enquiries");
  });
  it("needs real numbers before drawing a conclusion", () => {
    const pro = { packTier: "pro" };
    expect(keys(build({ ...pro, facts: facts({ views_14d: 40, enquiries_14d: 0 }) }))).not.toContain("views_low_enquiries");
    expect(keys(build({ ...pro, facts: facts({ views_14d: 120, enquiries_14d: 1 }) }))).toContain("views_low_enquiries");
    expect(keys(build({ ...pro, facts: facts({ views_14d: 120, enquiries_14d: 3 }) }))).not.toContain("views_low_enquiries");
    expect(keys(build({ ...pro, facts: facts({ attended_30d: 4 }) }))).not.toContain("viewings_no_offers");
    expect(keys(build({ ...pro, facts: facts({ attended_30d: 6, offers_total: 0 }) }))).toContain("viewings_no_offers");
    expect(keys(build({ ...pro, facts: facts({ attended_30d: 6, offers_total: 1 }) }))).not.toContain("viewings_no_offers");
  });
  it("never says a price should drop", () => {
    const r = build({ packTier: "pro", facts: facts({ views_14d: 120, enquiries_14d: 0 }) });
    expect(JSON.stringify(r)).not.toMatch(/reduce|lower your price|drop your price/i);
  });
});

describe("ordering and counts", () => {
  it("puts urgent first and good news last", () => {
    const r = build({ facts: facts({ offers: [offerFact()], photos: 2 }) });
    const s = sortRecs(r);
    expect(s[0].priority).toBe("urgent");
    expect(s[s.length - 1].priority).toBe("positive");
  });
  it("keys are unique within a listing", () => {
    const signals = [sig("message", 2 * D), sig("document", 2 * D, { label: "lim" })];
    const r = build({ packTier: "pro", facts: facts({ photos: 1, unanswered_native: [{ contact_id: "b1", since: ago(H) }], offers: [offerFact()] }), buyers: [{ contactId: "b1", signals, overrideActive: false }] });
    expect(new Set(keys(r)).size).toBe(r.length);
  });
  it("counts by priority", () => {
    const c = countByPriority(build({ facts: facts({ offers: [offerFact()], photos: 2 }) }));
    expect(c.urgent).toBe(1);
    expect(c.medium).toBe(1);
    expect(c.positive).toBe(1);
  });
});

describe("done, snooze and dismiss", () => {
  const recs = build({ facts: facts({ photos: 2 }) });
  const few = find(recs, "few_photos") as Rec;
  const st = (over: Partial<RecState> = {}): RecState => ({ listing_id: "L1", rec_key: "few_photos", fingerprint: few.fingerprint, status: "dismissed", until: null, ...over });

  it("hides a dismissed or completed item while nothing has changed", () => {
    expect(keys(applyStates(recs, [st()], NOW).visible)).not.toContain("few_photos");
    expect(applyStates(recs, [st({ status: "completed" })], NOW).hidden.map((x) => x.hiddenBy)).toEqual(["completed"]);
  });
  it("brings it back when the situation changes", () => {
    expect(keys(applyStates(recs, [st({ fingerprint: "photos:1" })], NOW).visible)).toContain("few_photos");
  });
  it("a snooze hides it until its date", () => {
    expect(keys(applyStates(recs, [st({ status: "snoozed", until: ago(-2 * D) })], NOW).visible)).not.toContain("few_photos");
    expect(keys(applyStates(recs, [st({ status: "snoozed", until: ago(H) })], NOW).visible)).toContain("few_photos");
    expect(keys(applyStates(recs, [st({ status: "snoozed", until: null })], NOW).visible)).toContain("few_photos");
  });
  it("one listing's choice never hides another listing's item", () => {
    expect(keys(applyStates(recs, [st({ listing_id: "L2" })], NOW).visible)).toContain("few_photos");
  });
});
