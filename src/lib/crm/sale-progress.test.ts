import { describe, expect, it } from "vitest";
import {
  CONDITION_KINDS,
  CONDITION_STATUSES,
  SALE_DISCLAIMER,
  addressedCount,
  allAddressed,
  attentionAcross,
  attentionItems,
  conditionProblem,
  dateProblem,
  daysUntil,
  dueText,
  isConditionKind,
  isConditionStatus,
  isDateField,
  isDateOnly,
  isMarkField,
  journey,
  kindLabel,
  normaliseSale,
  normaliseSales,
  nzToday,
  reminderStage,
  settlementDate,
  statusLabel,
  type Condition,
  type Sale,
} from "./sale-progress";

const O = "11111111-1111-4111-8111-111111111111";
const L = "22222222-2222-4222-8222-222222222222";
const TODAY = "2027-01-10";

const cond = (over: Partial<Condition> = {}): Condition => ({ id: "c" + Math.random().toString(36).slice(2, 7), kind: "finance", label: "Subject to finance", due_on: null, status: "pending", ...over });
const sale = (over: Partial<Sale> = {}): Sale => ({
  offer_id: O, listing_id: L, listing_title: "12 Queen Street", full: true, buyer_name: "Sarah", amount: 925000, unconditional_at: null,
  offer_settlement_date: null, tracking: true, deposit_expected_on: null, deposit_received_at: null, inspection_on: null, inspection_done_at: null,
  settlement_on: null, settlement_completed_at: null, conditions: [], events: [], ...over,
});
const keys = (s: Sale) => attentionItems(s, TODAY).map((a) => a.key);
const find = (s: Sale, k: string) => attentionItems(s, TODAY).find((a) => a.key === k);

describe("kinds, statuses and fields", () => {
  it("has the seven kinds, each with a label", () => {
    expect(CONDITION_KINDS.map((k) => k.key)).toEqual(["finance", "building_report", "lim", "title", "solicitor_approval", "sale_of_property", "other"]);
    expect(CONDITION_KINDS.every((k) => k.label.length > 0)).toBe(true);
    expect(isConditionKind("lim")).toBe(true);
    expect(isConditionKind("deposit")).toBe(false);
    expect(kindLabel("finance")).toBe("Subject to finance");
    expect(kindLabel("nonsense")).toBe("Other condition");
  });
  it("has the four statuses", () => {
    expect(CONDITION_STATUSES.map((s) => s.key)).toEqual(["pending", "satisfied", "waived", "not_satisfied"]);
    expect(isConditionStatus("waived")).toBe(true);
    expect(isConditionStatus("done")).toBe(false);
    expect(statusLabel("not_satisfied")).toBe("Not satisfied");
    expect(statusLabel("?")).toBe("Pending");
  });
  it("names the date and mark fields the database accepts", () => {
    expect(["deposit_expected_on", "inspection_on", "settlement_on"].every(isDateField)).toBe(true);
    expect(["deposit_received", "inspection_done", "settlement_completed"].every(isMarkField)).toBe(true);
    expect(isDateField("deposit_received")).toBe(false);
    expect(isMarkField("settlement_on")).toBe(false);
  });
});

describe("dates", () => {
  it("checks a date is real", () => {
    expect(isDateOnly("2027-02-28")).toBe(true);
    expect(isDateOnly("2027-02-30")).toBe(false);
    expect(isDateOnly("2027-1-5")).toBe(false);
    expect(isDateOnly(null)).toBe(false);
  });
  it("uses the New Zealand date", () => {
    expect(nzToday(new Date("2027-01-01T20:00:00Z"))).toBe("2027-01-02");
    expect(nzToday(new Date("2027-01-01T10:00:00Z"))).toBe("2027-01-01");
  });
  it("counts whole days, across a month end and a leap day", () => {
    expect(daysUntil("2027-01-13", "2027-01-10")).toBe(3);
    expect(daysUntil("2027-01-10", "2027-01-10")).toBe(0);
    expect(daysUntil("2027-01-08", "2027-01-10")).toBe(-2);
    expect(daysUntil("2027-02-01", "2027-01-31")).toBe(1);
    expect(daysUntil("2028-03-01", "2028-02-28")).toBe(2);
    expect(daysUntil(null, TODAY)).toBeNull();
    expect(daysUntil("garbage", TODAY)).toBeNull();
    expect(daysUntil("2027-01-10", "garbage")).toBeNull();
  });
  it("words how far off a date is", () => {
    expect([-3, -1, 0, 1, 2, 10].map(dueText)).toEqual(["overdue by 3 days", "overdue by 1 day", "due today", "due tomorrow", "due in 2 days", "due in 10 days"]);
  });
  it("accepts a past date up to a year back and a future one up to two years ahead", () => {
    expect(dateProblem("", TODAY)).toBeNull();
    expect(dateProblem("2027-01-01", TODAY)).toBeNull();
    expect(dateProblem("2026-01-10", TODAY)).toBeNull();
    expect(dateProblem("2026-01-09", TODAY)).toBe("That date is too far in the past.");
    expect(dateProblem("2029-01-09", TODAY)).toBeNull(); // exactly 730 days ahead, because 2028 is a leap year
    expect(dateProblem("2029-01-10", TODAY)).toBe("That date is too far ahead.");
    expect(dateProblem("2027-13-40", TODAY)).toBe("Choose a full date.");
  });
  it("checks a condition before it is saved", () => {
    expect(conditionProblem("finance", "", "2027-01-20", TODAY)).toBeNull();
    expect(conditionProblem("other", "  ", "", TODAY)).toBe("Describe the condition.");
    expect(conditionProblem("other", "Approval from the body corporate", "", TODAY)).toBeNull();
    expect(conditionProblem("nonsense", "x", "", TODAY)).toBe("Choose a type of condition.");
    expect(conditionProblem("lim", "x".repeat(101), "", TODAY)).toBe("Keep the description under 100 characters.");
    expect(conditionProblem("lim", "", "2031-01-01", TODAY)).toBe("That date is too far ahead.");
  });
});

describe("reminder points", () => {
  it("uses 7, 3, 1, 0 and overdue, and nothing otherwise", () => {
    const t = [-40, -31, -30, -1, 0, 1, 2, 3, 4, 7, 8, 30].map(reminderStage);
    expect(t).toEqual([null, null, -1, -1, 0, 1, 3, 3, 7, 7, null, null]);
    expect(reminderStage(null)).toBeNull();
  });
});

describe("conditions", () => {
  it("counts the ones satisfied or waived", () => {
    const cs = [cond({ status: "satisfied" }), cond({ status: "waived" }), cond({ status: "pending" }), cond({ status: "not_satisfied" })];
    expect(addressedCount(cs)).toEqual({ addressed: 2, total: 4 });
    expect(allAddressed(cs)).toBe(false);
    expect(allAddressed([cond({ status: "satisfied" }), cond({ status: "waived" })])).toBe(true);
    expect(allAddressed([])).toBe(false);
  });
});

describe("the journey", () => {
  it("starts at conditions once the offer is accepted", () => {
    const s = journey(sale({ conditions: [cond()] }));
    expect(s.map((x) => x.state)).toEqual(["done", "current", "upcoming", "upcoming"]);
    expect(s[1].note).toBe("0 of 1 satisfied or waived.");
  });
  it("moves to unconditional once every condition is addressed, but never marks it done itself", () => {
    const s = journey(sale({ conditions: [cond({ status: "satisfied" }), cond({ status: "waived" })] }));
    expect(s.map((x) => x.state)).toEqual(["done", "done", "current", "upcoming"]);
    expect(s[2].note).toContain("Your lawyer confirms this");
  });
  it("is done only when the sale has been marked unconditional", () => {
    const s = journey(sale({ unconditional_at: "2027-01-05T00:00:00Z", conditions: [cond()] }));
    expect(s.map((x) => x.state)).toEqual(["done", "done", "done", "current"]);
  });
  it("is complete once settlement is recorded", () => {
    const s = journey(sale({ unconditional_at: "2027-01-05T00:00:00Z", settlement_completed_at: "2027-02-01T00:00:00Z" }));
    expect(s.every((x) => x.state === "done")).toBe(true);
  });
  it("says when no conditions are tracked", () => {
    expect(journey(sale())[1].note).toBe("No conditions tracked yet.");
  });
});

describe("what needs attention: conditions", () => {
  it("an overdue condition is urgent", () => {
    const x = find(sale({ conditions: [cond({ id: "a", due_on: "2027-01-08" })] }), "cond:a");
    expect([x?.severity, x?.title]).toEqual(["urgent", "Subject to finance overdue by 2 days"]);
    expect(x?.detail).toContain("Check with your lawyer");
  });
  it("one due today is urgent, within 3 days is high, within a week is medium, later is nothing", () => {
    const sev = (due: string) => find(sale({ conditions: [cond({ id: "a", due_on: due })] }), "cond:a")?.severity ?? null;
    expect([sev("2027-01-10"), sev("2027-01-13"), sev("2027-01-14"), sev("2027-01-17"), sev("2027-01-18")]).toEqual(["high", "high", "medium", "medium", null]);
  });
  it("a satisfied or waived condition is never mentioned", () => {
    for (const status of ["satisfied", "waived"] as const) expect(keys(sale({ conditions: [cond({ id: "a", due_on: "2027-01-05", status })] }))).not.toContain("cond:a");
  });
  it("a condition that was not satisfied is urgent, and the advice is to talk to a lawyer", () => {
    const x = find(sale({ conditions: [cond({ id: "a", status: "not_satisfied" })] }), "cond:a");
    expect(x?.severity).toBe("urgent");
    expect(x?.detail).toContain("cannot tell you how this affects your agreement");
  });
  it("asks for a date when a pending condition has none, but not once the sale is unconditional", () => {
    expect(find(sale({ conditions: [cond({ id: "a" })] }), "cond:a")?.title).toBe("Add a due date for Subject to finance");
    expect(keys(sale({ unconditional_at: "2027-01-05T00:00:00Z", conditions: [cond({ id: "a" })] }))).not.toContain("cond:a");
  });
  it("when every condition is addressed, it tells the seller to ask their lawyer, never to assume", () => {
    const x = find(sale({ conditions: [cond({ status: "satisfied" })] }), "all-addressed");
    expect(x?.severity).toBe("high");
    expect(x?.detail).toContain("Ask your lawyer to confirm");
    expect(keys(sale({ unconditional_at: "2027-01-05T00:00:00Z", conditions: [cond({ status: "satisfied" })] }))).not.toContain("all-addressed");
  });
});

describe("what needs attention: milestones", () => {
  it("a deposit date that has passed is high, and the seller is sent to their lawyer", () => {
    const x = find(sale({ deposit_expected_on: "2027-01-08" }), "deposit");
    expect([x?.severity, x?.title]).toEqual(["high", "Your recorded deposit date has passed"]);
    expect(x?.detail).toContain("trust account");
  });
  it("a deposit within 3 days is medium, and later is nothing", () => {
    expect(find(sale({ deposit_expected_on: "2027-01-13" }), "deposit")?.severity).toBe("medium");
    expect(find(sale({ deposit_expected_on: "2027-01-14" }), "deposit")).toBeUndefined();
  });
  it("nothing once the deposit is recorded as received", () => {
    expect(keys(sale({ deposit_expected_on: "2027-01-08", deposit_received_at: "2027-01-09T00:00:00Z" }))).not.toContain("deposit");
  });
  it("an inspection works the same way", () => {
    expect(find(sale({ inspection_on: "2027-01-09" }), "inspection")?.severity).toBe("high");
    expect(find(sale({ inspection_on: "2027-01-11" }), "inspection")?.severity).toBe("medium");
    expect(keys(sale({ inspection_on: "2027-01-09", inspection_done_at: "2027-01-09T01:00:00Z" }))).not.toContain("inspection");
  });
  it("a settlement date that has passed is urgent, and the seller is not told it has settled", () => {
    const x = find(sale({ settlement_on: "2027-01-09" }), "settlement");
    expect([x?.severity, x?.title]).toEqual(["urgent", "Your settlement date has passed"]);
    expect(x?.detail).toContain("If settlement has completed, record it here");
  });
  it("settlement is high within 3 days and medium within a week", () => {
    expect(find(sale({ settlement_on: "2027-01-13" }), "settlement")?.severity).toBe("high");
    expect(find(sale({ settlement_on: "2027-01-17" }), "settlement")?.severity).toBe("medium");
    expect(find(sale({ settlement_on: "2027-01-18" }), "settlement")).toBeUndefined();
  });
  it("uses the date on the accepted offer until the seller records one", () => {
    expect(settlementDate(sale({ offer_settlement_date: "2027-01-12" }))).toBe("2027-01-12");
    expect(settlementDate(sale({ offer_settlement_date: "2027-01-12", settlement_on: "2027-01-20" }))).toBe("2027-01-20");
    expect(find(sale({ offer_settlement_date: "2027-01-12" }), "settlement")?.severity).toBe("high");
  });
  it("once settlement is recorded, nothing needs attention", () => {
    expect(attentionItems(sale({ settlement_completed_at: "2027-01-09T00:00:00Z", settlement_on: "2027-01-01", conditions: [cond({ due_on: "2027-01-01" })] }), TODAY)).toEqual([]);
  });
});

describe("tracking and pack", () => {
  it("suggests starting to track a sale that is not tracked", () => {
    expect(keys(sale({ tracking: false }))).toEqual(["start"]);
    expect(keys(sale({ tracking: true }))).not.toContain("start");
  });
  it("a Starter sale gets no suggestions", () => {
    expect(attentionItems(sale({ full: false, tracking: false, settlement_on: "2027-01-01" }), TODAY)).toEqual([]);
  });
});

describe("ordering across sales", () => {
  it("puts urgent first, then the soonest", () => {
    const a = sale({ listing_title: "A", conditions: [cond({ id: "a", due_on: "2027-01-13" })] });
    const b = sale({ offer_id: "33333333-3333-4333-8333-333333333333", listing_title: "B", conditions: [cond({ id: "b", due_on: "2027-01-05" })] });
    const all = attentionAcross([a, b], TODAY);
    expect(all.map((x) => [x.sale.listing_title, x.item.severity])).toEqual([["B", "urgent"], ["A", "high"]]);
  });
  it("gives the same order whichever order the sales come in", () => {
    const a = sale({ listing_title: "A", conditions: [cond({ id: "a", due_on: "2027-01-13" })] });
    const b = sale({ offer_id: "33333333-3333-4333-8333-333333333333", listing_title: "B", conditions: [cond({ id: "b", due_on: "2027-01-13" })] });
    expect(attentionAcross([a, b], TODAY).map((x) => x.sale.listing_title)).toEqual(attentionAcross([b, a], TODAY).map((x) => x.sale.listing_title));
  });
});

describe("reading what the database returns", () => {
  it("copes with nothing at all", () => {
    expect(normaliseSales(null)).toEqual({ today: "", sales: [] });
    expect(normaliseSales({ sales: "x" })).toEqual({ today: "", sales: [] });
    expect(normaliseSale(null)).toBeNull();
    expect(normaliseSale({ offer_id: "nope", listing_id: L })).toBeNull();
  });
  it("tidies a sale, giving safe defaults to anything odd", () => {
    const s = normaliseSale({
      offer_id: O, listing_id: L, listing_title: "", full: true, buyer_name: "", amount: "925000", tracking: true, deposit_expected_on: "2027-02-01", inspection_on: "bad",
      conditions: [{ id: "c1", kind: "mystery", label: "", due_on: "nope", status: "bogus" }, { label: "no id" }],
      events: [{ detail: "Added a condition", created_at: "2027-01-02T00:00:00Z" }, { detail: "Newer", created_at: "2027-01-05T00:00:00Z" }, { detail: "", created_at: "2027-01-06T00:00:00Z" }, { detail: "No date", created_at: "x" }],
    }) as Sale;
    expect([s.listing_title, s.buyer_name, s.amount, s.deposit_expected_on, s.inspection_on]).toEqual(["Listing", "Buyer", 925000, "2027-02-01", null]);
    expect(s.conditions).toEqual([{ id: "c1", kind: "other", label: "Other condition", due_on: null, status: "pending" }]);
    expect(s.events.map((e) => e.detail)).toEqual(["Newer", "Added a condition"]);
  });
  it("reads a list and drops a sale with no usable id", () => {
    const d = normaliseSales({ today: "2027-01-10", sales: [{ offer_id: O, listing_id: L }, { offer_id: "x", listing_id: L }] });
    expect(d.today).toBe("2027-01-10");
    expect(d.sales.length).toBe(1);
  });
});

describe("what the seller is told", () => {
  it("says VendorHub does not decide what is unconditional or settled, and that deposits go to the lawyer", () => {
    expect(SALE_DISCLAIMER).toContain("does not decide whether your agreement is unconditional");
    expect(SALE_DISCLAIMER).toContain("Deposits are paid to your lawyer's trust account, never through VendorHub");
    expect(SALE_DISCLAIMER).toContain("not legal advice");
  });
});
