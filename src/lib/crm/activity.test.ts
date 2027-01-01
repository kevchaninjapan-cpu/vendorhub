import { describe, expect, it } from "vitest";
import {
  attendanceText,
  attendanceToDb,
  confirmedLinks,
  findDuplicates,
  isAttendanceValue,
  isContactKind,
  mergeTimelines,
  normaliseEmail,
  normalisePhone,
  pairKey,
  reasonText,
  summarise,
  type ContactLink,
  type MatchRow,
  type TimelineRow,
} from "./activity";

const row = (over: Partial<TimelineRow> & { event_kind: string; happened_at: string }): TimelineRow => ({
  detail: "x",
  event_state: null,
  ref_id: null,
  ...over,
});

describe("timeline merging", () => {
  it("puts the newest event first", () => {
    const m = mergeTimelines([
      { via: null, rows: [row({ event_kind: "message_in", happened_at: "2027-01-01T00:00:00Z", ref_id: "1" }), row({ event_kind: "offer", happened_at: "2027-01-03T00:00:00Z", ref_id: "2" })] },
    ]);
    expect(m.map((e) => e.event_kind)).toEqual(["offer", "message_in"]);
  });

  it("combines a linked contact's events and says where they came from", () => {
    const m = mergeTimelines([
      { via: null, rows: [row({ event_kind: "message_in", happened_at: "2027-01-02T00:00:00Z", ref_id: "a" })] },
      { via: "Sarah (email)", rows: [row({ event_kind: "enquiry_in", happened_at: "2027-01-01T00:00:00Z", ref_id: "b" })] },
    ]);
    expect(m.map((e) => e.via)).toEqual([null, "Sarah (email)"]);
  });

  it("never shows the same event twice", () => {
    const r = row({ event_kind: "offer", happened_at: "2027-01-01T00:00:00Z", ref_id: "z" });
    expect(mergeTimelines([{ via: null, rows: [r, r] }]).length).toBe(1);
  });

  it("keeps events that only share a time", () => {
    const t = "2027-01-01T00:00:00Z";
    const m = mergeTimelines([{ via: null, rows: [row({ event_kind: "offer", happened_at: t, ref_id: "1" }), row({ event_kind: "message_in", happened_at: t, ref_id: "2" })] }]);
    expect(m.length).toBe(2);
  });

  it("orders ties the same way every time", () => {
    const t = "2027-01-01T00:00:00Z";
    const a = row({ event_kind: "offer", happened_at: t, ref_id: "1" });
    const b = row({ event_kind: "message_in", happened_at: t, ref_id: "2" });
    expect(mergeTimelines([{ via: null, rows: [a, b] }]).map((e) => e.event_kind)).toEqual(mergeTimelines([{ via: null, rows: [b, a] }]).map((e) => e.event_kind));
  });

  it("copes with a bad date and respects the limit", () => {
    const rows = [row({ event_kind: "offer", happened_at: "not a date", ref_id: "1" }), row({ event_kind: "offer", happened_at: "2027-01-01T00:00:00Z", ref_id: "2" })];
    expect(mergeTimelines([{ via: null, rows }]).length).toBe(2);
    expect(mergeTimelines([{ via: null, rows }], 1).length).toBe(1);
    expect(mergeTimelines([{ via: null, rows }], 0)).toEqual([]);
  });
});

describe("activity summary", () => {
  it("counts what happened and nothing else", () => {
    const s = summarise([
      row({ event_kind: "message_in", happened_at: "2027-01-01T00:00:00Z" }),
      row({ event_kind: "message_out", happened_at: "2027-01-01T00:00:00Z" }),
      row({ event_kind: "enquiry_in", happened_at: "2027-01-01T00:00:00Z" }),
      row({ event_kind: "viewing", event_state: "attended", happened_at: "2027-01-01T00:00:00Z" }),
      row({ event_kind: "viewing", event_state: "missed", happened_at: "2027-01-01T00:00:00Z" }),
      row({ event_kind: "viewing", event_state: "upcoming", happened_at: "2027-01-01T00:00:00Z" }),
      row({ event_kind: "viewing", event_state: "unrecorded", happened_at: "2027-01-01T00:00:00Z" }),
      row({ event_kind: "viewing", event_state: "cancelled", happened_at: "2027-01-01T00:00:00Z" }),
      row({ event_kind: "offer", happened_at: "2027-01-01T00:00:00Z" }),
      row({ event_kind: "document_access", happened_at: "2027-01-01T00:00:00Z" }),
      row({ event_kind: "document_access", happened_at: "2027-01-01T00:00:00Z" }),
    ]);
    expect(s).toEqual({ messagesFromBuyer: 1, enquiries: 1, viewingsAttended: 1, viewingsMissed: 1, viewingsBooked: 2, offers: 1, documentAccess: 2 });
  });
});

describe("contact details", () => {
  it("normalises email addresses", () => {
    expect(normaliseEmail("  Buyer@Example.COM ")).toBe("buyer@example.com");
    expect(normaliseEmail("nope")).toBeNull();
    expect(normaliseEmail("")).toBeNull();
    expect(normaliseEmail(null)).toBeNull();
  });

  it("treats +64 and 0 numbers as the same", () => {
    expect(normalisePhone("021 123 4567")).toBe("0211234567");
    expect(normalisePhone("+64 21 123 4567")).toBe("0211234567");
    expect(normalisePhone("0064 21 123 4567")).toBe("0211234567");
    expect(normalisePhone("(09) 555-1234")).toBe("095551234");
  });

  it("ignores numbers that are too short or too long", () => {
    expect(normalisePhone("12345")).toBeNull();
    expect(normalisePhone("")).toBeNull();
    expect(normalisePhone(null)).toBeNull();
    expect(normalisePhone("1".repeat(16))).toBeNull();
  });
});

const person = (over: Partial<MatchRow> & { c_id: string }): MatchRow => ({
  c_kind: "manual",
  c_name: "Someone",
  c_email: null,
  c_phone: null,
  ...over,
});

describe("duplicate suggestions", () => {
  it("suggests contacts that share an email address", () => {
    const s = findDuplicates([person({ c_id: "1", c_kind: "external", c_email: "A@x.com" }), person({ c_id: "2", c_email: "a@x.com" })], []);
    expect(s.length).toBe(1);
    expect(s[0].reasons).toEqual(["email"]);
  });

  it("matches phone numbers across a registered buyer and a seller-entered contact", () => {
    const s = findDuplicates([person({ c_id: "1", c_kind: "native", c_phone: "+64211234567" }), person({ c_id: "2", c_phone: "021 123 4567" })], []);
    expect(s.length).toBe(1);
    expect(s[0].reasons).toEqual(["phone"]);
  });

  it("reports both reasons when both match", () => {
    const s = findDuplicates([person({ c_id: "1", c_email: "a@x.com", c_phone: "0211234567" }), person({ c_id: "2", c_kind: "external", c_email: "a@x.com", c_phone: "0211234567" })], []);
    expect(s[0].reasons).toEqual(["email", "phone"]);
    expect(reasonText(s[0].reasons)).toBe("Same email address and phone number");
  });

  it("does not suggest people with different details, or with no details", () => {
    expect(findDuplicates([person({ c_id: "1", c_email: "a@x.com" }), person({ c_id: "2", c_email: "b@x.com" })], [])).toEqual([]);
    expect(findDuplicates([person({ c_id: "1" }), person({ c_id: "2" })], [])).toEqual([]);
    expect(findDuplicates([person({ c_id: "1", c_phone: "12345" }), person({ c_id: "2", c_phone: "12345" })], [])).toEqual([]);
  });

  it("does not compare a contact with itself", () => {
    const p = person({ c_id: "1", c_email: "a@x.com" });
    expect(findDuplicates([p, { ...p }], [])).toEqual([]);
  });

  it("does not show a pair again once the seller has answered, in either order", () => {
    const rows = [person({ c_id: "1", c_email: "a@x.com" }), person({ c_id: "2", c_email: "a@x.com" })];
    const same: ContactLink = { a_kind: "manual", a_id: "2", b_kind: "manual", b_id: "1", status: "same" };
    const different: ContactLink = { a_kind: "manual", a_id: "1", b_kind: "manual", b_id: "2", status: "different" };
    expect(findDuplicates(rows, [same])).toEqual([]);
    expect(findDuplicates(rows, [different])).toEqual([]);
  });

  it("builds the same pair key whichever way round", () => {
    expect(pairKey("manual", "1", "native", "2")).toBe(pairKey("native", "2", "manual", "1"));
  });

  it("finds the contacts a seller has confirmed are the same person", () => {
    const links: ContactLink[] = [
      { a_kind: "external", a_id: "e", b_kind: "manual", b_id: "m", status: "same" },
      { a_kind: "external", a_id: "e", b_kind: "native", b_id: "n", status: "different" },
    ];
    expect(confirmedLinks(links, "manual", "m")).toEqual([{ kind: "external", id: "e" }]);
    expect(confirmedLinks(links, "external", "e")).toEqual([{ kind: "manual", id: "m" }]);
    expect(confirmedLinks(links, "native", "n")).toEqual([]);
  });
});

describe("attendance values", () => {
  it("accepts only known values", () => {
    expect(isAttendanceValue("yes")).toBe(true);
    expect(isAttendanceValue("maybe")).toBe(false);
    expect(isContactKind("native")).toBe(true);
    expect(isContactKind("admin")).toBe(false);
  });

  it("maps to the database and back to words", () => {
    expect(attendanceToDb("yes")).toBe(true);
    expect(attendanceToDb("no")).toBe(false);
    expect(attendanceToDb("clear")).toBeNull();
    expect(attendanceText(true)).toBe("Attended");
    expect(attendanceText(false)).toBe("Did not attend");
    expect(attendanceText(null)).toBe("Not recorded");
  });
});
