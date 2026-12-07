// src/lib/calendar/ics.ts
//
// Builds calendar invite files (.ics) for viewings and open homes.
// Pure code: no database, no network, no packages. Works in Outlook,
// Google Calendar and Apple Calendar.
//
// Times are written in UTC (ending in "Z"). Every calendar app converts
// them to the viewer's own time zone, so NZ daylight saving is handled
// automatically and nobody sees the wrong time.

export type IcsEvent = {
  /** Stable ID for this booking, e.g. the viewing row id. Re-downloading updates the same calendar entry. */
  id: string;
  startsAt: Date | string;
  endsAt: Date | string;
  title: string;
  location?: string | null;
  description?: string | null;
  /** Link back to the listing or booking page. */
  url?: string | null;
  /** Set true for a cancelled booking: calendar apps remove the entry. */
  cancelled?: boolean;
  /** Bump when the time changes so calendars replace the old entry. Defaults to 0. */
  sequence?: number;
  /** Minutes before the start to show a reminder. Defaults to 60. Use null for none. */
  reminderMinutes?: number | null;
};

const PRODUCT_ID = "-//VendorHub//Viewings//EN";
const UID_DOMAIN = "vendorhub.co.nz";

function toDate(value: Date | string): Date {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) throw new Error(`Invalid date: ${String(value)}`);
  return d;
}

/** 2026-11-28T01:30:00.000Z -> 20261128T013000Z */
function formatUtc(value: Date | string): string {
  return toDate(value).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Escape text as the calendar standard requires: backslash, semicolon, comma, line breaks. */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\r|\n/g, "\\n");
}

/**
 * Lines must be at most 75 bytes. Longer lines are split and each
 * continuation starts with a space. Splits never cut a character in half
 * (important for macrons such as Ä, Ä“, Å in NZ place names).
 */
function foldLine(line: string): string {
  const encoder = new TextEncoder();
  if (encoder.encode(line).length <= 75) return line;
  const parts: string[] = [];
  let current = "";
  let currentBytes = 0;
  for (const ch of line) {
    const chBytes = encoder.encode(ch).length;
    const limit = parts.length === 0 ? 75 : 74; // continuation lines lose 1 byte to the leading space
    if (currentBytes + chBytes > limit) {
      parts.push(current);
      current = "";
      currentBytes = 0;
    }
    current += ch;
    currentBytes += chBytes;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

export function buildIcs(event: IcsEvent, now: Date = new Date()): string {
  const start = toDate(event.startsAt);
  const end = toDate(event.endsAt);
  if (end.getTime() <= start.getTime()) throw new Error("Viewing end time must be after its start time");

  const cancelled = event.cancelled === true;
  const reminder = event.reminderMinutes === undefined ? 60 : event.reminderMinutes;

  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:${PRODUCT_ID}`,
    "CALSCALE:GREGORIAN",
    `METHOD:${cancelled ? "CANCEL" : "PUBLISH"}`,
    "BEGIN:VEVENT",
    `UID:${event.id}@${UID_DOMAIN}`,
    `DTSTAMP:${formatUtc(now)}`,
    `DTSTART:${formatUtc(start)}`,
    `DTEND:${formatUtc(end)}`,
    `SEQUENCE:${event.sequence ?? 0}`,
    `STATUS:${cancelled ? "CANCELLED" : "CONFIRMED"}`,
    `SUMMARY:${escapeText(cancelled ? `Cancelled: ${event.title}` : event.title)}`,
  ];
  if (event.location) lines.push(`LOCATION:${escapeText(event.location)}`);
  if (event.description) lines.push(`DESCRIPTION:${escapeText(event.description)}`);
  if (event.url) lines.push(`URL:${event.url}`);
  if (!cancelled && reminder !== null && reminder > 0) {
    lines.push(
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${escapeText(event.title)}`,
      `TRIGGER:-PT${Math.round(reminder)}M`,
      "END:VALARM",
    );
  }
  lines.push("END:VEVENT", "END:VCALENDAR");

  return lines.map(foldLine).join("\r\n") + "\r\n";
}

/** Safe file name, e.g. "viewing-12-smith-st-2026-11-28.ics" */
export function icsFileName(label: string, startsAt: Date | string): string {
  const slug = label
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40) || "viewing";
  const day = toDate(startsAt).toLocaleDateString("en-CA", { timeZone: "Pacific/Auckland" }); // YYYY-MM-DD
  return `viewing-${slug}-${day}.ics`;
}

/** Headers for returning the file from a route handler. */
export function icsHeaders(fileName: string): HeadersInit {
  return {
    "Content-Type": "text/calendar; charset=utf-8",
    "Content-Disposition": `attachment; filename="${fileName}"`,
    "Cache-Control": "private, no-store",
  };
}