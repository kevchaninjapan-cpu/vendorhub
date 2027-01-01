// src/lib/crm/activity.ts
// Plain, testable rules for the buyer activity timeline and duplicate suggestions.
// No database or browser code here. The database decides what a seller is allowed to
// see. This file only tidies it up and compares it.

export type ContactKind = "native" | "external" | "manual";
export const CONTACT_KINDS: readonly ContactKind[] = ["native", "external", "manual"];

export function isContactKind(v: unknown): v is ContactKind {
  return typeof v === "string" && (CONTACT_KINDS as readonly string[]).includes(v);
}

// ---------- Timeline ----------

export type TimelineRow = {
  happened_at: string;
  event_kind: string;
  detail: string;
  event_state: string | null;
  ref_id: string | null;
};

/** via is the name of a linked contact the event came from, or null for this contact's own events. */
export type TimelineEvent = TimelineRow & { via: string | null };

export const EVENT_LABELS: Record<string, string> = {
  message_in: "Message",
  message_out: "Your reply",
  enquiry_in: "Email enquiry",
  reply_out: "Email reply",
  viewing_request: "Viewing request",
  viewing: "Viewing",
  offer: "Offer",
  document_access: "Document access",
  contact_added: "Contact added",
};

export const MAX_TIMELINE_EVENTS = 300;

function time(iso: string): number {
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
}

/** Newest first. The same event never appears twice. */
export function mergeTimelines(parts: { via: string | null; rows: TimelineRow[] }[], limit: number = MAX_TIMELINE_EVENTS): TimelineEvent[] {
  const seen = new Set<string>();
  const out: TimelineEvent[] = [];
  for (const part of parts) {
    for (const row of part.rows) {
      const key = [part.via ?? "", row.event_kind, row.ref_id ?? "", row.happened_at].join("|");
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({ ...row, via: part.via });
    }
  }
  out.sort(
    (a, b) =>
      time(b.happened_at) - time(a.happened_at) ||
      a.event_kind.localeCompare(b.event_kind) ||
      (a.ref_id ?? "").localeCompare(b.ref_id ?? ""),
  );
  return out.slice(0, Math.max(0, limit));
}

export type ActivitySummary = {
  messagesFromBuyer: number;
  enquiries: number;
  viewingsAttended: number;
  viewingsMissed: number;
  viewingsBooked: number;
  offers: number;
  documentAccess: number;
};

/** Counts only. Nothing here is a score, and it does not say how interested anyone is. */
export function summarise(events: TimelineRow[]): ActivitySummary {
  const s: ActivitySummary = {
    messagesFromBuyer: 0,
    enquiries: 0,
    viewingsAttended: 0,
    viewingsMissed: 0,
    viewingsBooked: 0,
    offers: 0,
    documentAccess: 0,
  };
  for (const e of events) {
    if (e.event_kind === "message_in") s.messagesFromBuyer++;
    else if (e.event_kind === "enquiry_in") s.enquiries++;
    else if (e.event_kind === "offer") s.offers++;
    else if (e.event_kind === "document_access") s.documentAccess++;
    else if (e.event_kind === "viewing") {
      if (e.event_state === "attended") s.viewingsAttended++;
      else if (e.event_state === "missed") s.viewingsMissed++;
      else if (e.event_state !== "cancelled") s.viewingsBooked++;
    }
  }
  return s;
}

// ---------- Contact details ----------

/** Lower-case, trimmed. Returns null when it does not look like an email address. */
export function normaliseEmail(raw: string | null | undefined): string | null {
  const v = (raw ?? "").trim().toLowerCase();
  if (v.length < 5 || v.length > 254) return null;
  return /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v) ? v : null;
}

/**
 * Digits only, with +64 and 0064 treated as a leading 0, so "+64 21 123 4567"
 * and "021 123 4567" match. Very short or very long numbers return null.
 */
export function normalisePhone(raw: string | null | undefined): string | null {
  let d = (raw ?? "").replace(/\D/g, "");
  if (d.startsWith("0064")) d = "0" + d.slice(4);
  else if (d.startsWith("64") && d.length >= 9) d = "0" + d.slice(2);
  if (d.length < 8 || d.length > 15) return null;
  return d;
}

// ---------- Possible duplicate contacts ----------

export type MatchRow = {
  c_kind: ContactKind;
  c_id: string;
  c_name: string;
  c_email: string | null;
  c_phone: string | null;
};

export type ContactLink = {
  a_kind: ContactKind;
  a_id: string;
  b_kind: ContactKind;
  b_id: string;
  status: "same" | "different";
};

export type Suggestion = { a: MatchRow; b: MatchRow; reasons: ("email" | "phone")[] };

const ref = (kind: string, id: string) => `${kind}:${id}`;

/** The same key whichever way round the two contacts are given. */
export function pairKey(aKind: string, aId: string, bKind: string, bId: string): string {
  const x = ref(aKind, aId);
  const y = ref(bKind, bId);
  return x < y ? `${x}|${y}` : `${y}|${x}`;
}

/**
 * Suggests contacts on ONE listing that may be the same person. It only suggests.
 * It never merges anything, and a pair the seller has already answered is not shown again.
 * A registered buyer's private account email is never used, because it is not given to sellers.
 */
export function findDuplicates(rows: MatchRow[], links: ContactLink[]): Suggestion[] {
  const answered = new Set(links.map((l) => pairKey(l.a_kind, l.a_id, l.b_kind, l.b_id)));
  const out: Suggestion[] = [];
  for (let i = 0; i < rows.length; i++) {
    for (let j = i + 1; j < rows.length; j++) {
      const a = rows[i];
      const b = rows[j];
      if (a.c_kind === b.c_kind && a.c_id === b.c_id) continue;
      if (answered.has(pairKey(a.c_kind, a.c_id, b.c_kind, b.c_id))) continue;
      const reasons: ("email" | "phone")[] = [];
      const ea = normaliseEmail(a.c_email);
      const eb = normaliseEmail(b.c_email);
      if (ea && eb && ea === eb) reasons.push("email");
      const pa = normalisePhone(a.c_phone);
      const pb = normalisePhone(b.c_phone);
      if (pa && pb && pa === pb) reasons.push("phone");
      if (reasons.length > 0) out.push({ a, b, reasons });
    }
  }
  return out;
}

/** Contacts the seller has confirmed are the same person as the given one. */
export function confirmedLinks(links: ContactLink[], kind: string, id: string): { kind: ContactKind; id: string }[] {
  const me = ref(kind, id);
  const found: { kind: ContactKind; id: string }[] = [];
  for (const l of links) {
    if (l.status !== "same") continue;
    if (ref(l.a_kind, l.a_id) === me) found.push({ kind: l.b_kind, id: l.b_id });
    else if (ref(l.b_kind, l.b_id) === me) found.push({ kind: l.a_kind, id: l.a_id });
  }
  return found;
}

export function reasonText(reasons: ("email" | "phone")[]): string {
  if (reasons.length === 2) return "Same email address and phone number";
  return reasons[0] === "email" ? "Same email address" : "Same phone number";
}

// ---------- Attendance ----------

export type AttendanceValue = "yes" | "no" | "clear";

export function isAttendanceValue(v: unknown): v is AttendanceValue {
  return v === "yes" || v === "no" || v === "clear";
}

export function attendanceToDb(v: AttendanceValue): boolean | null {
  return v === "yes" ? true : v === "no" ? false : null;
}

export function attendanceText(attended: boolean | null): string {
  return attended === true ? "Attended" : attended === false ? "Did not attend" : "Not recorded";
}

export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
