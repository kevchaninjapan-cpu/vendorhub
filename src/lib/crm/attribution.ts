// src/lib/crm/attribution.ts
// Marketing attribution: which channel each person first came through, and how far they got.
// Plain rules, no database or browser code, so every number can be tested.
//
// A channel is the way someone first got in touch, AS RECORDED: the property email address they used,
// or the source the seller chose when adding them. It shows which of the seller's advertised
// addresses people used. It does not prove where they found the property.
import { isContactKind, UUID_RE, type ContactKind } from "./activity";
import { LOST_REASON_LABELS } from "./pipeline";

// ---------- Channels ----------

export const CHANNEL_LABELS: Record<string, string> = {
  vendorhub: "VendorHub",
  direct: "Direct email",
  trade_me: "Trade Me",
  facebook: "Facebook",
  instagram: "Instagram",
  google: "Google",
  print: "Printed advertising",
  open_home: "Open home",
  phone: "Phone",
  referral: "Referral",
  word_of_mouth: "Word of mouth",
  other: "Other",
};

export function channelKey(source: string | null | undefined): string {
  return source && CHANNEL_LABELS[source] ? source : "other";
}

export function channelLabel(source: string | null | undefined): string {
  return CHANNEL_LABELS[channelKey(source)];
}

/** Rates are only shown once a channel has this many people, so a single lucky enquiry does not look like a trend. */
export const MIN_SAMPLE = 10;

/** Packs whose listings get viewings, offers and lost reasons by channel. Everyone gets the counts of people. */
export const TRACKED_TIERS: readonly string[] = ["pro", "elite"];

export const PERIODS: { key: string; label: string; days: number | null }[] = [
  { key: "all", label: "All time", days: null },
  { key: "30", label: "Last 30 days", days: 30 },
  { key: "90", label: "Last 90 days", days: 90 },
  { key: "365", label: "Last 12 months", days: 365 },
];

export function parsePeriod(v: unknown): string {
  return typeof v === "string" && PERIODS.some((p) => p.key === v) ? v : "all";
}

// ---------- What the database returns ----------

export type AttrListing = { id: string; title: string; tier: string; status: string };
export type AttrContact = {
  listing_id: string;
  kind: ContactKind;
  contact_id: string;
  source: string;
  first_at: string | null;
  booked: boolean;
  viewed: boolean;
  offered: boolean;
  accepted: boolean;
  stage: string | null;
  lost: boolean;
  lost_reason: string | null;
};
export type AttrLink = { listing_id: string; a_kind: ContactKind; a_id: string; b_kind: ContactKind; b_id: string };
export type AttrRaw = { listings: AttrListing[]; contacts: AttrContact[]; links: AttrLink[] };

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const str = (v: unknown): string => (typeof v === "string" ? v : "");

/** Tidies what the database returns. Anything odd is dropped or given a safe default. */
export function normaliseAttribution(raw: unknown): AttrRaw {
  const r = rec(raw);
  const listings: AttrListing[] = [];
  for (const x of arr(r.listings)) {
    const o = rec(x);
    if (!UUID_RE.test(str(o.id))) continue;
    listings.push({ id: str(o.id), title: str(o.title) || "Listing", tier: str(o.tier), status: str(o.status) });
  }
  const contacts: AttrContact[] = [];
  for (const x of arr(r.contacts)) {
    const o = rec(x);
    if (!isContactKind(o.kind) || !UUID_RE.test(str(o.listing_id)) || !UUID_RE.test(str(o.contact_id))) continue;
    contacts.push({
      listing_id: str(o.listing_id),
      kind: o.kind,
      contact_id: str(o.contact_id),
      source: channelKey(str(o.source)),
      first_at: str(o.first_at) || null,
      booked: o.booked === true,
      viewed: o.viewed === true,
      offered: o.offered === true,
      accepted: o.accepted === true,
      stage: str(o.stage) || null,
      lost: o.lost === true,
      lost_reason: str(o.lost_reason) || null,
    });
  }
  const links: AttrLink[] = [];
  for (const x of arr(r.links)) {
    const o = rec(x);
    if (!isContactKind(o.a_kind) || !isContactKind(o.b_kind) || !UUID_RE.test(str(o.listing_id)) || !UUID_RE.test(str(o.a_id)) || !UUID_RE.test(str(o.b_id))) continue;
    links.push({ listing_id: str(o.listing_id), a_kind: o.a_kind, a_id: str(o.a_id), b_kind: o.b_kind, b_id: str(o.b_id) });
  }
  return { listings, contacts, links };
}

// ---------- People ----------

export type Person = {
  listingId: string;
  /** Whether viewings, offers and lost reasons are counted for this person (Pro and Elite listings). */
  tracked: boolean;
  source: string;
  /** Milliseconds, or 0 when the time is not known. */
  firstAt: number;
  /** 1 contacted, 2 viewing booked, 3 viewed, 4 offer made, 5 offer accepted. */
  reached: number;
  lost: boolean;
  lostReason: string | null;
  memberCount: number;
};

const STAGE_REACHED: Record<string, number> = { enquired: 1, viewing_booked: 2, viewed: 3, offer_made: 4, negotiating: 4, accepted: 5, lost: 1 };
const KIND_RANK: Record<string, number> = { external: 0, manual: 1, native: 2 };

function memberReached(c: AttrContact): number {
  if (c.kind === "native") return c.accepted ? 5 : c.offered ? 4 : c.viewed ? 3 : c.booked ? 2 : 1;
  return (c.stage && STAGE_REACHED[c.stage]) || 1;
}

function ms(iso: string | null): number {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? t : 0;
}

/**
 * One person per contact, except that contacts the seller has confirmed are the same person are counted
 * once. A person's channel is the channel of their first contact. Links across different listings, or to
 * a contact that is not in the list, are ignored.
 */
export function buildPeople(raw: AttrRaw): Person[] {
  const tier = new Map(raw.listings.map((l) => [l.id, l.tier]));
  const byKey = new Map<string, AttrContact>();
  for (const c of raw.contacts) byKey.set(`${c.listing_id}|${c.kind}:${c.contact_id}`, c);

  const parent = new Map<string, string>();
  const find = (k: string): string => {
    let root = k;
    while ((parent.get(root) ?? root) !== root) root = parent.get(root) as string;
    parent.set(k, root);
    return root;
  };
  for (const k of byKey.keys()) parent.set(k, k);
  for (const l of raw.links) {
    const a = `${l.listing_id}|${l.a_kind}:${l.a_id}`;
    const b = `${l.listing_id}|${l.b_kind}:${l.b_id}`;
    if (!byKey.has(a) || !byKey.has(b)) continue;
    const ra = find(a);
    const rb = find(b);
    if (ra !== rb) parent.set(ra < rb ? rb : ra, ra < rb ? ra : rb);
  }

  const groups = new Map<string, AttrContact[]>();
  for (const [k, c] of byKey) {
    const root = find(k);
    groups.set(root, [...(groups.get(root) ?? []), c]);
  }

  const people: Person[] = [];
  for (const members of groups.values()) {
    const ordered = [...members].sort((a, b) => {
      const ta = ms(a.first_at) || Infinity;
      const tb = ms(b.first_at) || Infinity;
      return ta - tb || KIND_RANK[a.kind] - KIND_RANK[b.kind] || a.contact_id.localeCompare(b.contact_id);
    });
    const first = ordered[0];
    const reached = Math.max(...members.map(memberReached));
    const lost = reached < 5 && members.some((m) => m.lost);
    const known = members.map((m) => ms(m.first_at)).filter((t) => t > 0);
    people.push({
      listingId: first.listing_id,
      tracked: TRACKED_TIERS.includes(tier.get(first.listing_id) ?? ""),
      source: first.source,
      firstAt: known.length > 0 ? Math.min(...known) : 0,
      reached,
      lost,
      lostReason: lost ? (ordered.find((m) => m.lost_reason)?.lost_reason ?? null) : null,
      memberCount: members.length,
    });
  }
  return people.sort((a, b) => b.firstAt - a.firstAt || a.source.localeCompare(b.source) || a.listingId.localeCompare(b.listingId));
}

export function filterPeople(people: Person[], opts: { days: number | null; listingId: string | null; now?: Date }): Person[] {
  const cutoff = opts.days === null ? null : (opts.now ?? new Date()).getTime() - opts.days * 86_400_000;
  return people.filter((p) => (opts.listingId === null || p.listingId === opts.listingId) && (cutoff === null || (p.firstAt > 0 && p.firstAt >= cutoff)));
}

// ---------- Summary ----------

export type ChannelRow = {
  channel: string;
  label: string;
  people: number;
  tracked: number;
  booked: number;
  viewed: number;
  offered: number;
  accepted: number;
  lost: number;
};

export type Summary = {
  rows: ChannelRow[];
  total: ChannelRow;
  lostReasons: { key: string; label: string; count: number }[];
  noReason: number;
  anyUntracked: boolean;
};

function emptyRow(channel: string, label: string): ChannelRow {
  return { channel, label, people: 0, tracked: 0, booked: 0, viewed: 0, offered: 0, accepted: 0, lost: 0 };
}

function add(row: ChannelRow, p: Person): void {
  row.people++;
  if (!p.tracked) return;
  row.tracked++;
  if (p.reached >= 2) row.booked++;
  if (p.reached >= 3) row.viewed++;
  if (p.reached >= 4) row.offered++;
  if (p.reached >= 5) row.accepted++;
  if (p.lost) row.lost++;
}

export function summarise(people: Person[]): Summary {
  const by = new Map<string, ChannelRow>();
  const total = emptyRow("all", "All channels");
  const reasons = new Map<string, number>();
  let noReason = 0;
  for (const p of people) {
    const row = by.get(p.source) ?? emptyRow(p.source, channelLabel(p.source));
    add(row, p);
    by.set(p.source, row);
    add(total, p);
    if (p.tracked && p.lost) {
      if (p.lostReason && LOST_REASON_LABELS[p.lostReason]) reasons.set(p.lostReason, (reasons.get(p.lostReason) ?? 0) + 1);
      else noReason++;
    }
  }
  const rows = [...by.values()].sort((a, b) => b.people - a.people || a.label.localeCompare(b.label));
  const lostReasons = [...reasons.entries()]
    .map(([key, count]) => ({ key, label: LOST_REASON_LABELS[key], count }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  return { rows, total, lostReasons, noReason, anyUntracked: total.tracked < total.people };
}

/** A whole-number percentage, or null when there are too few people to say anything. */
export function percent(part: number, whole: number): number | null {
  if (whole < MIN_SAMPLE || whole <= 0) return null;
  return Math.round((part / whole) * 100);
}

// ---------- Export ----------

/** Quotes a value for a spreadsheet, and stops a cell that starts with = + - or @ being read as a formula. */
export function csvCell(v: string | number): string {
  let s = String(v);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

export function toCsv(s: Summary): string {
  const header = ["Channel", "People", "Counted for viewings and offers", "Viewing booked", "Viewed", "Offer made", "Offer accepted", "Lost"];
  const line = (r: ChannelRow) => [r.label, r.people, r.tracked, r.booked, r.viewed, r.offered, r.accepted, r.lost].map(csvCell).join(",");
  return [header.map(csvCell).join(","), ...s.rows.map(line), line(s.total)].join("\r\n") + "\r\n";
}

export function marketingHref(period: string, listing: string | null, base = "/account/marketing"): string {
  const q: string[] = [];
  if (period !== "all") q.push(`period=${encodeURIComponent(period)}`);
  if (listing && UUID_RE.test(listing)) q.push(`listing=${listing}`);
  return q.length > 0 ? `${base}?${q.join("&")}` : base;
}

export function parseListing(v: unknown, listings: AttrListing[]): string | null {
  return typeof v === "string" && UUID_RE.test(v) && listings.some((l) => l.id === v) ? v : null;
}

export const ATTRIBUTION_NOTES: string[] = [
  "A channel is how someone first got in touch, as recorded: the email address they used, or the source you chose when adding them. It shows which of your advertised addresses people used. It does not prove where they found your home.",
  "If you have confirmed that an email contact and a registered buyer are the same person, they are counted once, under the channel of their first contact.",
  "Viewings, offers and lost buyers are counted for Pro and Elite listings. Email contacts only count as booked or viewed if you set their stage.",
  "Percentages appear only once a channel has 10 or more people. Below that, the numbers are too small to compare.",
  "Archived contacts are left out.",
];
