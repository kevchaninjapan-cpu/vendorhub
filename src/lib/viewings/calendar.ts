// src/lib/viewings/calendar.ts
// "Add to calendar" links for a booked viewing. Pure text building, no network calls.

export type CalendarEvent = {
  id: string;
  title: string;
  /** Leave empty when the street address is hidden */
  location: string;
  start: string; // ISO time
  end: string; // ISO time
  url: string;
};

/** 2026-02-14T22:30:00.000Z -> 20260214T223000Z */
export function icsStamp(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function esc(text: string): string {
  return text.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

// Lines longer than 75 characters are split, as the calendar format asks
function fold(line: string): string {
  if (line.length <= 75) return line;
  const parts: string[] = [];
  let rest = line;
  parts.push(rest.slice(0, 75));
  rest = rest.slice(75);
  while (rest.length > 0) {
    parts.push(" " + rest.slice(0, 74));
    rest = rest.slice(74);
  }
  return parts.join("\r\n");
}

export function buildIcs(e: CalendarEvent, now: Date = new Date()): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//VendorHub//Viewing//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.id}@vendorhub`,
    `DTSTAMP:${icsStamp(now.toISOString())}`,
    `DTSTART:${icsStamp(e.start)}`,
    `DTEND:${icsStamp(e.end)}`,
    `SUMMARY:${esc(`Viewing: ${e.title}`)}`,
    ...(e.location ? [`LOCATION:${esc(e.location)}`] : []),
    `DESCRIPTION:${esc(`Your viewing booked on VendorHub. Details: ${e.url}`)}`,
    `URL:${e.url}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** A link a browser can download as a calendar file (opens in Apple, Outlook and most calendars). */
export function icsDataUri(e: CalendarEvent, now?: Date): string {
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(buildIcs(e, now));
}

export function googleCalendarUrl(e: CalendarEvent): string {
  const p = new URLSearchParams({
    action: "TEMPLATE",
    text: `Viewing: ${e.title}`,
    dates: `${icsStamp(e.start)}/${icsStamp(e.end)}`,
    details: `Your viewing booked on VendorHub. Details: ${e.url}`,
  });
  if (e.location) p.set("location", e.location);
  return "https://calendar.google.com/calendar/render?" + p.toString();
}
