// src/lib/crm/pipeline.ts
// Plain rules for CRM D: stages and lost reasons for email and added contacts, task helpers,
// the automatic task switches, and tidying what the database returns. No database or browser
// code here, so every rule can be tested. Nothing here contacts a buyer.
import { isContactKind, UUID_RE, type ContactKind } from "./activity";
import type { Level } from "./interest";

// ---------- Stages ----------

export type Stage = "enquired" | "viewing_booked" | "viewed" | "offer_made" | "negotiating" | "accepted" | "lost";

export const STAGES: { key: Stage; label: string }[] = [
  { key: "enquired", label: "Enquired" },
  { key: "viewing_booked", label: "Viewing booked" },
  { key: "viewed", label: "Viewed" },
  { key: "offer_made", label: "Offer made" },
  { key: "negotiating", label: "Negotiating" },
  { key: "accepted", label: "Accepted" },
  { key: "lost", label: "Lost" },
];

export const STAGE_LABELS = Object.fromEntries(STAGES.map((s) => [s.key, s.label])) as Record<Stage, string>;

export function isStage(v: unknown): v is Stage {
  return typeof v === "string" && STAGES.some((s) => s.key === v);
}

export function stageIndex(stage: string): number {
  const i = STAGES.findIndex((s) => s.key === stage);
  return i === -1 ? 0 : i;
}

// ---------- Lost reasons ----------

export const LOST_REASONS: { key: string; label: string }[] = [
  { key: "bought_elsewhere", label: "Bought another home" },
  { key: "price", label: "Price was too high" },
  { key: "finance", label: "Could not arrange finance" },
  { key: "unsuitable", label: "The home was not right for them" },
  { key: "no_response", label: "Stopped responding" },
  { key: "not_interested", label: "Lost interest" },
  { key: "other", label: "Another reason" },
];

export const LOST_REASON_LABELS = Object.fromEntries(LOST_REASONS.map((r) => [r.key, r.label])) as Record<string, string>;

export function isLostReason(v: unknown): v is string {
  return typeof v === "string" && LOST_REASONS.some((r) => r.key === v);
}

// ---------- Tasks ----------

export const MAX_TASK_TITLE = 200;

export type TaskTarget = { kind: ContactKind; contactId: string };

const NATIVE_KEYS = ["viewing_followup", "viewing_missed", "buyer_hot", "buyer_due_diligence", "buyer_agreement", "buyer_repeat_viewings", "buyer_quiet"];

/**
 * Which buyer a recommendation is about, read from its key. Offers and property suggestions are not
 * about one buyer, so they return null and get no "Add as task" button.
 */
export function taskTargetFromRec(key: string): TaskTarget | null {
  const unanswered = /^buyer_unanswered:(native|external):([^:\s]+)$/.exec(key);
  if (unanswered) return { kind: unanswered[1] as ContactKind, contactId: unanswered[2] };
  const m = /^([a-z_]+):([^:\s]+)$/.exec(key);
  if (m && NATIVE_KEYS.includes(m[1])) return { kind: "native", contactId: m[2] };
  return null;
}

/** Today's date in New Zealand as YYYY-MM-DD. */
export function nzToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

export function addDays(dateOnly: string, days: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateOnly);
  if (!m) return dateOnly;
  const t = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + days);
  return new Date(t).toISOString().slice(0, 10);
}

/** The day after today, in New Zealand. */
export function defaultTaskDue(now: Date = new Date()): string {
  return addDays(nzToday(now), 1);
}

export function isDateOnly(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  return Number.isFinite(Date.parse(v + "T00:00:00Z")) && new Date(Date.parse(v + "T00:00:00Z")).toISOString().slice(0, 10) === v;
}

/** An error message for a follow-up task that is not valid, or null if it is fine. */
export function taskProblem(title: string, due: string, today: string): string | null {
  const t = title.trim();
  if (t.length === 0) return "Describe the follow-up.";
  if (t.length > MAX_TASK_TITLE) return `Keep the follow-up under ${MAX_TASK_TITLE} characters.`;
  if (!isDateOnly(due)) return "Choose a due date.";
  if (due < today) return "Choose today or a later date.";
  return null;
}

// ---------- Automatic task switches ----------

export type RuleKey = "viewing_followup" | "offer_response";

export const RULES: { key: RuleKey; label: string; help: string }[] = [
  { key: "viewing_followup", label: "After a viewing", help: "When you mark a buyer as having attended, add a follow-up task for the next day." },
  { key: "offer_response", label: "When an offer arrives", help: "When a buyer sends an offer, add a task to respond the same day." },
];

export type RuleSettings = Record<RuleKey, boolean>;

export function isRuleKey(v: unknown): v is RuleKey {
  return typeof v === "string" && RULES.some((r) => r.key === v);
}

/** Both switches are on unless the seller has turned one off. */
export function normaliseRuleSettings(raw: unknown): RuleSettings {
  const r = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return { viewing_followup: r.viewing_followup !== false, offer_response: r.offer_response !== false };
}

// ---------- Email and added contacts in the pipeline ----------

export type ExtraKind = "external" | "manual";
export type ExtraTask = { id: string; title: string; due_on: string; done: boolean };
export type ExtraLead = {
  listing_id: string;
  listing_title: string;
  kind: ExtraKind;
  contact_id: string;
  name: string;
  phone: string | null;
  sources: string[];
  stage: Stage;
  interest: Level;
  last_contact_at: string | null;
  lost_reason: string | null;
  tasks: ExtraTask[];
};
export type ExtraDue = { id: string; title: string; due_on: string; listing_id: string; contact_id: string; kind: ExtraKind; overdue: boolean };
export type Extras = { today: string; leads: ExtraLead[]; due: ExtraDue[] };

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const levelOf = (v: unknown): Level => (v === "hot" || v === "warm" || v === "cold" ? v : "none");
const extraKind = (v: unknown): ExtraKind | null => (v === "external" || v === "manual" ? v : null);

/** Tidies what the database returns. Anything odd is dropped or given a safe default. */
export function normaliseExtras(raw: unknown): Extras {
  const r = rec(raw);
  const leads: ExtraLead[] = [];
  for (const x of arr(r.leads)) {
    const o = rec(x);
    const kind = extraKind(o.kind);
    const listing = str(o.listing_id);
    const contact = str(o.contact_id);
    if (!kind || !UUID_RE.test(listing) || !UUID_RE.test(contact)) continue;
    leads.push({
      listing_id: listing,
      listing_title: str(o.listing_title) || "Listing",
      kind,
      contact_id: contact,
      name: str(o.name) || "Contact",
      phone: str(o.phone) || null,
      sources: arr(o.sources).filter((s): s is string => typeof s === "string"),
      stage: isStage(o.stage) ? o.stage : "enquired",
      interest: levelOf(o.interest),
      last_contact_at: str(o.last_contact_at) || null,
      lost_reason: str(o.lost_reason) || null,
      tasks: arr(o.tasks)
        .map((t): ExtraTask => ({ id: str(rec(t).id), title: str(rec(t).title), due_on: str(rec(t).due_on), done: rec(t).done === true }))
        .filter((t) => t.id && t.title),
    });
  }
  const due: ExtraDue[] = [];
  for (const x of arr(r.due)) {
    const o = rec(x);
    const kind = extraKind(o.kind);
    if (!kind || !str(o.id) || !str(o.title)) continue;
    due.push({ id: str(o.id), title: str(o.title), due_on: str(o.due_on), listing_id: str(o.listing_id), contact_id: str(o.contact_id), kind, overdue: o.overdue === true });
  }
  return { today: str(r.today), leads: sortExtraLeads(leads), due };
}

function time(iso: string | null): number {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? t : 0;
}

/** Stage order, then most recent contact, then name. The same result whatever order the database used. */
export function sortExtraLeads(leads: ExtraLead[]): ExtraLead[] {
  return [...leads].sort(
    (a, b) => stageIndex(a.stage) - stageIndex(b.stage) || time(b.last_contact_at) - time(a.last_contact_at) || a.name.localeCompare(b.name) || a.contact_id.localeCompare(b.contact_id),
  );
}

// ---------- Interest and lost reasons beside registered buyers ----------

export type InterestEntry = { listing_id: string; contact_id: string; level: Level; source: "automatic" | "override" | "none" };
export type LostEntry = { listing_id: string; kind: string; contact_id: string; reason: string };
export type Decorated = { interest_level: Level | null; interest_source: string | null; lost_reason: string | null };

/** Adds each registered buyer's interest level and lost reason to their pipeline card. */
export function mergePipelineLeads<T extends { listing_id: string; buyer_id: string }>(leads: T[], interest: InterestEntry[], lost: LostEntry[]): (T & Decorated)[] {
  const byInterest = new Map(interest.map((i) => [`${i.listing_id}:${i.contact_id}`, i]));
  const byLost = new Map<string, string>();
  for (const l of lost) {
    const key = `${l.listing_id}:${l.contact_id}`;
    if (l.kind === "native" && !byLost.has(key)) byLost.set(key, l.reason); // the first one seen is the newest
  }
  return leads.map((l) => {
    const key = `${l.listing_id}:${l.buyer_id}`;
    const i = byInterest.get(key);
    return { ...l, interest_level: i ? i.level : null, interest_source: i ? i.source : null, lost_reason: byLost.get(key) ?? null };
  });
}

// ---------- Stage history ----------

export type StageEvent = { event: string; stage: string | null; reason: string | null; created_at: string };

export function describeStageEvent(e: StageEvent, kind?: string): string {
  if (e.event === "lost_reason") return `Marked as lost: ${(e.reason && LOST_REASON_LABELS[e.reason]) || LOST_REASON_LABELS.other}`;
  // Registered buyers go back to the automatic stage. Email and added contacts have none, so they go back to Enquired.
  if (e.stage === null || e.stage === "") return kind === "external" || kind === "manual" ? "Stage set back to Enquired" : "Stage set back to automatic";
  return `Moved to ${isStage(e.stage) ? STAGE_LABELS[e.stage] : e.stage}`;
}

export function normaliseEvents(raw: unknown): StageEvent[] {
  return arr(raw)
    .map((x): StageEvent => ({ event: str(rec(x).event), stage: typeof rec(x).stage === "string" ? (rec(x).stage as string) : null, reason: typeof rec(x).reason === "string" ? (rec(x).reason as string) : null, created_at: str(rec(x).created_at) }))
    .filter((e) => (e.event === "stage" || e.event === "lost_reason") && Number.isFinite(Date.parse(e.created_at)))
    .sort((a, b) => Date.parse(b.created_at) - Date.parse(a.created_at));
}

export { isContactKind };
