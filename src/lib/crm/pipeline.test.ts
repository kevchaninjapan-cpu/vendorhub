import { describe, expect, it } from "vitest";
import {
  LOST_REASONS,
  RULES,
  STAGES,
  addDays,
  defaultTaskDue,
  describeStageEvent,
  isDateOnly,
  isLostReason,
  isRuleKey,
  isStage,
  mergePipelineLeads,
  normaliseEvents,
  normaliseExtras,
  normaliseRuleSettings,
  nzToday,
  sortExtraLeads,
  stageIndex,
  taskProblem,
  taskTargetFromRec,
  type ExtraLead,
} from "./pipeline";

const L = "11111111-1111-4111-8111-111111111111";
const C = "22222222-2222-4222-8222-222222222222";
const C2 = "33333333-3333-4333-8333-333333333333";

describe("stages", () => {
  it("has the seven stages in order, ending with lost", () => {
    expect(STAGES.map((s) => s.key)).toEqual(["enquired", "viewing_booked", "viewed", "offer_made", "negotiating", "accepted", "lost"]);
  });
  it("accepts only known stages", () => {
    expect(isStage("viewed")).toBe(true);
    expect(isStage("sold")).toBe(false);
    expect(isStage(null)).toBe(false);
  });
  it("orders stages, and puts an unknown one first", () => {
    expect(stageIndex("lost")).toBe(6);
    expect(stageIndex("enquired")).toBe(0);
    expect(stageIndex("mystery")).toBe(0);
  });
});

describe("lost reasons", () => {
  it("lists seven reasons, each with a key and a label", () => {
    expect(LOST_REASONS.length).toBe(7);
    expect(LOST_REASONS.every((r) => r.key && r.label)).toBe(true);
    expect(new Set(LOST_REASONS.map((r) => r.key)).size).toBe(7);
  });
  it("accepts only those keys", () => {
    expect(isLostReason("price")).toBe(true);
    expect(isLostReason("rude")).toBe(false);
    expect(isLostReason(undefined)).toBe(false);
  });
});

describe("which buyer a suggestion is about", () => {
  it("reads registered buyers from the keys the engine uses", () => {
    for (const k of ["viewing_followup", "viewing_missed", "buyer_hot", "buyer_due_diligence", "buyer_agreement", "buyer_repeat_viewings", "buyer_quiet"]) {
      expect(taskTargetFromRec(`${k}:${C}`)).toEqual({ kind: "native", contactId: C });
    }
  });
  it("reads unanswered messages and emails", () => {
    expect(taskTargetFromRec(`buyer_unanswered:native:${C}`)).toEqual({ kind: "native", contactId: C });
    expect(taskTargetFromRec(`buyer_unanswered:external:${C}`)).toEqual({ kind: "external", contactId: C });
  });
  it("gives nothing for offers, documents or marketing", () => {
    for (const k of [`offer_review:${C}`, `offer_accepted:${C}`, "offer_fell_through", `doc_missing:lim`, "pack_incomplete", "few_photos", "doc_address_gated", "no_open_home"]) {
      expect(taskTargetFromRec(k)).toBeNull();
    }
  });
  it("gives nothing for odd keys", () => {
    for (const k of ["", "buyer_hot:", "buyer_hot:a:b", "buyer_unanswered:admin:x", "buyer_unanswered:native", "BUYER_HOT:x"]) expect(taskTargetFromRec(k)).toBeNull();
  });
});

describe("dates", () => {
  it("adds days, across month and year ends and a leap year", () => {
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(addDays("2027-01-31", 1)).toBe("2027-02-01");
    expect(addDays("2028-02-28", 1)).toBe("2028-02-29");
    expect(addDays("2027-01-01", -1)).toBe("2026-12-31");
    expect(addDays("garbage", 1)).toBe("garbage");
  });
  it("uses the New Zealand date, not the UTC one", () => {
    expect(nzToday(new Date("2027-01-01T20:00:00Z"))).toBe("2027-01-02");
    expect(nzToday(new Date("2027-01-01T10:00:00Z"))).toBe("2027-01-01");
  });
  it("the default due date is the next New Zealand day", () => {
    expect(defaultTaskDue(new Date("2027-01-01T20:00:00Z"))).toBe("2027-01-03");
    expect(defaultTaskDue(new Date("2026-12-30T12:00:00Z"))).toBe("2027-01-01"); // already 31 December in New Zealand (UTC+13)
    expect(defaultTaskDue(new Date("2026-12-29T10:59:00Z"))).toBe("2026-12-30"); // 23:59 on the 29th in New Zealand
    expect(defaultTaskDue(new Date("2026-12-29T11:00:00Z"))).toBe("2026-12-31"); // midnight: now the 30th, so tomorrow is the 31st
  });
  it("checks a date is real", () => {
    expect(isDateOnly("2027-02-28")).toBe(true);
    expect(isDateOnly("2027-02-30")).toBe(false);
    expect(isDateOnly("2027-1-5")).toBe(false);
    expect(isDateOnly(20270105)).toBe(false);
  });
});

describe("follow-up task checks", () => {
  const today = "2027-01-10";
  it("accepts a good task", () => {
    expect(taskProblem("Call Sarah", "2027-01-11", today)).toBeNull();
    expect(taskProblem("  Call  ", today, today)).toBeNull();
  });
  it("rejects an empty or very long description", () => {
    expect(taskProblem("   ", "2027-01-11", today)).toBe("Describe the follow-up.");
    expect(taskProblem("x".repeat(201), "2027-01-11", today)).toBe("Keep the follow-up under 200 characters.");
    expect(taskProblem("x".repeat(200), "2027-01-11", today)).toBeNull();
  });
  it("rejects a missing, invalid or past date", () => {
    expect(taskProblem("Call", "", today)).toBe("Choose a due date.");
    expect(taskProblem("Call", "2027-13-40", today)).toBe("Choose a due date.");
    expect(taskProblem("Call", "2027-01-09", today)).toBe("Choose today or a later date.");
  });
});

describe("automatic task switches", () => {
  it("has two switches", () => {
    expect(RULES.map((r) => r.key)).toEqual(["viewing_followup", "offer_response"]);
    expect(isRuleKey("viewing_followup")).toBe(true);
    expect(isRuleKey("buyer_hot")).toBe(false);
  });
  it("are both on unless turned off", () => {
    expect(normaliseRuleSettings(null)).toEqual({ viewing_followup: true, offer_response: true });
    expect(normaliseRuleSettings({})).toEqual({ viewing_followup: true, offer_response: true });
    expect(normaliseRuleSettings({ viewing_followup: false })).toEqual({ viewing_followup: false, offer_response: true });
    expect(normaliseRuleSettings({ viewing_followup: false, offer_response: false })).toEqual({ viewing_followup: false, offer_response: false });
    expect(normaliseRuleSettings({ viewing_followup: "no" })).toEqual({ viewing_followup: true, offer_response: true });
  });
});

const lead = (over: Record<string, unknown> = {}) => ({
  listing_id: L, listing_title: "12 Queen Street", kind: "external", contact_id: C, name: "Sarah", phone: null, sources: ["facebook"],
  stage: "enquired", interest: "warm", last_contact_at: "2027-01-05T00:00:00Z", lost_reason: null, tasks: [], ...over,
});

describe("email and added contacts", () => {
  it("reads a well-formed lead", () => {
    const e = normaliseExtras({ today: "2027-01-10", leads: [lead({ tasks: [{ id: "t1", title: "Call", due_on: "2027-01-11", done: false }] })], due: [] });
    expect(e.leads.length).toBe(1);
    expect([e.leads[0].name, e.leads[0].stage, e.leads[0].interest, e.leads[0].kind]).toEqual(["Sarah", "enquired", "warm", "external"]);
    expect(e.leads[0].tasks).toEqual([{ id: "t1", title: "Call", due_on: "2027-01-11", done: false }]);
  });
  it("gives safe defaults for missing or odd values", () => {
    const e = normaliseExtras({ leads: [lead({ stage: "bogus", interest: "lukewarm", name: "", sources: "x", phone: "" })] });
    expect(e.leads[0].stage).toBe("enquired");
    expect(e.leads[0].interest).toBe("none");
    expect(e.leads[0].name).toBe("Contact");
    expect(e.leads[0].sources).toEqual([]);
    expect(e.leads[0].phone).toBeNull();
  });
  it("drops leads with an unknown kind or bad ids, and copes with nothing at all", () => {
    expect(normaliseExtras({ leads: [lead({ kind: "native" }), lead({ contact_id: "nope" }), lead({ listing_id: "" })] }).leads).toEqual([]);
    expect(normaliseExtras(null)).toEqual({ today: "", leads: [], due: [] });
    expect(normaliseExtras({ leads: "x", due: 5 }).leads).toEqual([]);
  });
  it("drops tasks with no id or title", () => {
    expect(normaliseExtras({ leads: [lead({ tasks: [{ id: "", title: "x" }, { id: "t", title: "" }] })] }).leads[0].tasks).toEqual([]);
  });
  it("reads tasks that are due", () => {
    const e = normaliseExtras({ due: [{ id: "t1", title: "Call", due_on: "2027-01-09", listing_id: L, contact_id: C, kind: "manual", overdue: true }, { id: "t2", title: "x", kind: "native" }] });
    expect(e.due.length).toBe(1);
    expect(e.due[0].overdue).toBe(true);
  });
  it("sorts by stage, then latest contact, then name", () => {
    const mk = (name: string, stage: string, at: string | null, id: string): ExtraLead => normaliseExtras({ leads: [lead({ name, stage, last_contact_at: at, contact_id: id })] }).leads[0];
    const a = mk("Zed", "viewed", "2027-01-01T00:00:00Z", C);
    const b = mk("Amy", "enquired", "2027-01-01T00:00:00Z", C2);
    const c = mk("Bob", "enquired", "2027-01-03T00:00:00Z", "44444444-4444-4444-8444-444444444444");
    const d = mk("Cal", "enquired", null, "55555555-5555-4555-8555-555555555555");
    expect(sortExtraLeads([a, b, c, d]).map((x) => x.name)).toEqual(["Bob", "Amy", "Cal", "Zed"]);
    expect(sortExtraLeads([d, c, b, a]).map((x) => x.name)).toEqual(["Bob", "Amy", "Cal", "Zed"]);
  });
});

describe("interest and lost reasons beside registered buyers", () => {
  const leads = [{ listing_id: L, buyer_id: C, name: "Sarah" }, { listing_id: L, buyer_id: C2, name: "James" }];
  it("adds each buyer's own level and where it came from", () => {
    const out = mergePipelineLeads(leads, [{ listing_id: L, contact_id: C, level: "hot", source: "override" }], []);
    expect([out[0].interest_level, out[0].interest_source]).toEqual(["hot", "override"]);
    expect([out[1].interest_level, out[1].interest_source]).toEqual([null, null]);
    expect(out[0].name).toBe("Sarah");
  });
  it("does not mix up the same buyer on a different listing", () => {
    const out = mergePipelineLeads(leads, [{ listing_id: "other", contact_id: C, level: "hot", source: "automatic" }], []);
    expect(out[0].interest_level).toBeNull();
  });
  it("uses the newest lost reason, which is the first one listed", () => {
    const lost = [
      { listing_id: L, kind: "native", contact_id: C, reason: "price" },
      { listing_id: L, kind: "native", contact_id: C, reason: "finance" },
    ];
    expect(mergePipelineLeads(leads, [], lost)[0].lost_reason).toBe("price");
    expect(mergePipelineLeads(leads, [], lost)[1].lost_reason).toBeNull();
  });
  it("ignores lost reasons recorded for email or added contacts", () => {
    expect(mergePipelineLeads(leads, [], [{ listing_id: L, kind: "external", contact_id: C, reason: "price" }])[0].lost_reason).toBeNull();
  });
  it("does not change the list it was given", () => {
    const copy = JSON.stringify(leads);
    mergePipelineLeads(leads, [{ listing_id: L, contact_id: C, level: "cold", source: "automatic" }], []);
    expect(JSON.stringify(leads)).toBe(copy);
  });
});

describe("stage history", () => {
  it("describes each kind of event in plain words", () => {
    expect(describeStageEvent({ event: "stage", stage: "viewed", reason: null, created_at: "x" })).toBe("Moved to Viewed");
    expect(describeStageEvent({ event: "stage", stage: null, reason: null, created_at: "x" })).toBe("Stage set back to automatic");
    expect(describeStageEvent({ event: "stage", stage: null, reason: null, created_at: "x" }, "native")).toBe("Stage set back to automatic");
    expect(describeStageEvent({ event: "stage", stage: null, reason: null, created_at: "x" }, "external")).toBe("Stage set back to Enquired");
    expect(describeStageEvent({ event: "stage", stage: null, reason: null, created_at: "x" }, "manual")).toBe("Stage set back to Enquired");
    expect(describeStageEvent({ event: "lost_reason", stage: null, reason: "price", created_at: "x" })).toBe("Marked as lost: Price was too high");
    expect(describeStageEvent({ event: "lost_reason", stage: null, reason: "unheard_of", created_at: "x" })).toBe("Marked as lost: Another reason");
    expect(describeStageEvent({ event: "stage", stage: "mystery", reason: null, created_at: "x" })).toBe("Moved to mystery");
  });
  it("puts the newest first and drops anything odd", () => {
    const out = normaliseEvents([
      { event: "stage", stage: "viewed", created_at: "2027-01-02T00:00:00Z" },
      { event: "stage", stage: "lost", created_at: "2027-01-05T00:00:00Z" },
      { event: "other", created_at: "2027-01-06T00:00:00Z" },
      { event: "stage", stage: "offer_made", created_at: "not a date" },
    ]);
    expect(out.map((e) => e.stage)).toEqual(["lost", "viewed"]);
    expect(normaliseEvents(null)).toEqual([]);
  });
});
