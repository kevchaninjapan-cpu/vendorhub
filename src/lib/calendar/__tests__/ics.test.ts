import { describe, it, expect } from "vitest";
import { buildIcs, icsFileName } from "../ics";

// 2pm on 15 January 2027 in Auckland (daylight saving, UTC+13) is 01:00 UTC.
const startsAt = new Date("2027-01-15T01:00:00Z");
const endsAt = new Date("2027-01-15T01:30:00Z");
const NOW = new Date("2027-01-01T00:00:00Z");

const base = { id: "viewing-1", startsAt, endsAt, title: "Open home: 12 Test Street" };

const lines = (ics: string) => ics.split("\r\n");
const unfold = (ics: string) => ics.replace(/\r\n /g, "");

describe("buildIcs", () => {
  it("writes times in UTC with a stable ID", () => {
    const ics = buildIcs(base, NOW);
    expect(ics).toContain("DTSTART:20270115T010000Z");
    expect(ics).toContain("DTEND:20270115T013000Z");
    expect(ics).toContain("UID:viewing-1@vendorhub.co.nz");
  });

  it("handles NZ winter time too (UTC+12)", () => {
    // 10am on 15 July 2027 in Auckland is 22:00 UTC the day before.
    const ics = buildIcs({ ...base, startsAt: "2027-07-14T22:00:00Z", endsAt: "2027-07-14T22:30:00Z" }, NOW);
    expect(ics).toContain("DTSTART:20270714T220000Z");
  });

  it("rejects an end time before the start", () => {
    expect(() => buildIcs({ ...base, endsAt: startsAt }, NOW)).toThrow();
  });

  it("uses CRLF line endings and the calendar wrapper", () => {
    const ics = buildIcs(base, NOW);
    expect(ics.startsWith("BEGIN:VCALENDAR\r\n")).toBe(true);
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
    expect(ics).not.toMatch(/[^\r]\n/);
  });

  it("escapes commas, semicolons and new lines", () => {
    const ics = unfold(buildIcs({ ...base, location: "12 Test Street, Remuera; Auckland", description: "Line one\nLine two" }, NOW));
    expect(ics).toContain("LOCATION:12 Test Street\\, Remuera\\; Auckland");
    expect(ics).toContain("DESCRIPTION:Line one\\nLine two");
  });

  it("folds long lines to 75 bytes, including macrons", () => {
    const long = "Kia ora koutou, haere mai ki te whare. ".repeat(10) + "\u0101\u0113\u012b\u014d\u016b".repeat(20);
    const ics = buildIcs({ ...base, description: long }, NOW);
    for (const line of lines(ics)) {
      expect(Buffer.byteLength(line, "utf8")).toBeLessThanOrEqual(75);
    }
    expect(unfold(ics)).toContain("\u0101\u0113\u012b\u014d\u016b".repeat(20));
  });

  it("adds a 60-minute reminder by default, or none when turned off", () => {
    const ics = buildIcs(base, NOW);
    expect(ics).toContain("BEGIN:VALARM");
    expect(ics).toContain("TRIGGER:-PT60M");
    expect(buildIcs({ ...base, reminderMinutes: 15 }, NOW)).toContain("TRIGGER:-PT15M");
    expect(buildIcs({ ...base, reminderMinutes: null }, NOW)).not.toContain("BEGIN:VALARM");
  });

  it("marks cancellations so calendars remove the event", () => {
    const ics = buildIcs({ ...base, cancelled: true, sequence: 1 }, NOW);
    expect(ics).toContain("METHOD:CANCEL");
    expect(ics).toContain("STATUS:CANCELLED");
    expect(ics).toContain("SEQUENCE:1");
    expect(ics).toContain("SUMMARY:Cancelled: Open home: 12 Test Street");
    expect(ics).not.toContain("BEGIN:VALARM");
  });
});

describe("icsFileName", () => {
  it("uses the Auckland date and a safe name", () => {
    // 11:30pm UTC on 14 Jan is 15 Jan in Auckland.
    expect(icsFileName("12 M\u0101ngere Rd, \u014ctara!", "2027-01-14T23:30:00Z")).toBe("viewing-12-mangere-rd-otara-2027-01-15.ics");
  });
});