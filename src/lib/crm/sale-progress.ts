// src/lib/crm/sale-progress.ts
// Sale progress: conditions, deposit, inspection and settlement, as plain rules.
// No database or browser code, so every rule can be tested. Nothing here contacts a buyer.
//
// VendorHub records the dates and statuses the seller enters. It does not check them. It never decides
// that an agreement is unconditional or that settlement has happened. The seller and their lawyer do.

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ---------- Conditions ----------

export type ConditionKind = "finance" | "building_report" | "lim" | "title" | "solicitor_approval" | "sale_of_property" | "other";

export const CONDITION_KINDS: { key: ConditionKind; label: string }[] = [
  { key: "finance", label: "Subject to finance" },
  { key: "building_report", label: "Subject to building report" },
  { key: "lim", label: "Subject to LIM" },
  { key: "title", label: "Subject to title" },
  { key: "solicitor_approval", label: "Subject to lawyer approval" },
  { key: "sale_of_property", label: "Subject to sale of another property" },
  { key: "other", label: "Other condition" },
];

export function isConditionKind(v: unknown): v is ConditionKind {
  return typeof v === "string" && CONDITION_KINDS.some((k) => k.key === v);
}

export function kindLabel(kind: string): string {
  return CONDITION_KINDS.find((k) => k.key === kind)?.label ?? "Other condition";
}

export type ConditionStatus = "pending" | "satisfied" | "waived" | "not_satisfied";

export const CONDITION_STATUSES: { key: ConditionStatus; label: string }[] = [
  { key: "pending", label: "Pending" },
  { key: "satisfied", label: "Satisfied" },
  { key: "waived", label: "Waived" },
  { key: "not_satisfied", label: "Not satisfied" },
];

export function isConditionStatus(v: unknown): v is ConditionStatus {
  return typeof v === "string" && CONDITION_STATUSES.some((s) => s.key === v);
}

export function statusLabel(status: string): string {
  return CONDITION_STATUSES.find((s) => s.key === status)?.label ?? "Pending";
}

// ---------- Milestones ----------

export type DateField = "deposit_expected_on" | "inspection_on" | "settlement_on";
export type MarkField = "deposit_received" | "inspection_done" | "settlement_completed";

export const DATE_FIELDS: readonly DateField[] = ["deposit_expected_on", "inspection_on", "settlement_on"];
export const MARK_FIELDS: readonly MarkField[] = ["deposit_received", "inspection_done", "settlement_completed"];

export function isDateField(v: unknown): v is DateField {
  return typeof v === "string" && (DATE_FIELDS as readonly string[]).includes(v);
}
export function isMarkField(v: unknown): v is MarkField {
  return typeof v === "string" && (MARK_FIELDS as readonly string[]).includes(v);
}

// ---------- Dates ----------

export function isDateOnly(v: unknown): v is string {
  if (typeof v !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return false;
  const t = Date.parse(v + "T00:00:00Z");
  return Number.isFinite(t) && new Date(t).toISOString().slice(0, 10) === v;
}

/** Today's date in New Zealand as YYYY-MM-DD. */
export function nzToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}

/** Whole days from today until a date. Negative means it has passed. Null when either date is not real. */
export function daysUntil(dueOn: string | null | undefined, today: string): number | null {
  if (!isDateOnly(dueOn) || !isDateOnly(today)) return null;
  return Math.round((Date.parse(dueOn + "T00:00:00Z") - Date.parse(today + "T00:00:00Z")) / 86_400_000);
}

export const MAX_DAYS_BACK = 365;
export const MAX_DAYS_AHEAD = 730;
export const MAX_LABEL = 100;

/** An error message for a date that cannot be saved, or null if it is fine. An empty date clears the field. */
export function dateProblem(date: string, today: string): string | null {
  if (date === "") return null;
  if (!isDateOnly(date)) return "Choose a full date.";
  const d = daysUntil(date, today);
  if (d === null) return "Choose a full date.";
  if (d < -MAX_DAYS_BACK) return "That date is too far in the past.";
  if (d > MAX_DAYS_AHEAD) return "That date is too far ahead.";
  return null;
}

export function conditionProblem(kind: string, label: string, due: string, today: string): string | null {
  if (!isConditionKind(kind)) return "Choose a type of condition.";
  const t = label.trim();
  if (kind === "other" && t.length === 0) return "Describe the condition.";
  if (t.length > MAX_LABEL) return `Keep the description under ${MAX_LABEL} characters.`;
  return dateProblem(due, today);
}

export function dueText(days: number): string {
  if (days < 0) return `overdue by ${-days} day${days === -1 ? "" : "s"}`;
  if (days === 0) return "due today";
  if (days === 1) return "due tomorrow";
  return `due in ${days} days`;
}

/**
 * The reminder point a date has reached: 7, 3, 1 or 0 days before, or -1 once it has passed. Null when
 * it is further off than a week, or more than 30 days overdue. The database uses the same table.
 */
export function reminderStage(days: number | null): 7 | 3 | 1 | 0 | -1 | null {
  if (days === null || days < -30) return null;
  if (days < 0) return -1;
  if (days === 0) return 0;
  if (days <= 1) return 1;
  if (days <= 3) return 3;
  if (days <= 7) return 7;
  return null;
}

// ---------- What the database returns ----------

export type Condition = { id: string; kind: ConditionKind; label: string; due_on: string | null; status: ConditionStatus };
export type SaleEvent = { detail: string; created_at: string };
export type Sale = {
  offer_id: string;
  listing_id: string;
  listing_title: string;
  full: boolean;
  buyer_name: string;
  amount: number;
  unconditional_at: string | null;
  offer_settlement_date: string | null;
  tracking: boolean;
  deposit_expected_on: string | null;
  deposit_received_at: string | null;
  inspection_on: string | null;
  inspection_done_at: string | null;
  settlement_on: string | null;
  settlement_completed_at: string | null;
  conditions: Condition[];
  events: SaleEvent[];
};
export type SalesData = { today: string; sales: Sale[] };

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const dateOrNull = (v: unknown): string | null => (isDateOnly(v) ? v : null);
const textOrNull = (v: unknown): string | null => (typeof v === "string" && v !== "" ? v : null);

function timeMs(iso: string | null): number {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) ? t : 0;
}

/** Tidies one sale from the database. Returns null if it has no usable identity. */
export function normaliseSale(raw: unknown): Sale | null {
  const o = rec(raw);
  if (!UUID_RE.test(str(o.offer_id)) || !UUID_RE.test(str(o.listing_id))) return null;
  const conditions: Condition[] = [];
  for (const x of arr(o.conditions)) {
    const c = rec(x);
    if (!str(c.id)) continue;
    const kind: ConditionKind = isConditionKind(c.kind) ? c.kind : "other";
    conditions.push({
      id: str(c.id),
      kind,
      label: str(c.label) || kindLabel(kind),
      due_on: dateOrNull(c.due_on),
      status: isConditionStatus(c.status) ? c.status : "pending",
    });
  }
  const events: SaleEvent[] = arr(o.events)
    .map((x): SaleEvent => ({ detail: str(rec(x).detail), created_at: str(rec(x).created_at) }))
    .filter((e) => e.detail !== "" && timeMs(e.created_at) > 0)
    .sort((a, b) => timeMs(b.created_at) - timeMs(a.created_at));
  const amount = Number(o.amount);
  return {
    offer_id: str(o.offer_id),
    listing_id: str(o.listing_id),
    listing_title: str(o.listing_title) || "Listing",
    full: o.full === true,
    buyer_name: str(o.buyer_name) || "Buyer",
    amount: Number.isFinite(amount) ? amount : 0,
    unconditional_at: textOrNull(o.unconditional_at),
    offer_settlement_date: dateOrNull(o.offer_settlement_date),
    tracking: o.tracking === true,
    deposit_expected_on: dateOrNull(o.deposit_expected_on),
    deposit_received_at: textOrNull(o.deposit_received_at),
    inspection_on: dateOrNull(o.inspection_on),
    inspection_done_at: textOrNull(o.inspection_done_at),
    settlement_on: dateOrNull(o.settlement_on),
    settlement_completed_at: textOrNull(o.settlement_completed_at),
    conditions,
    events,
  };
}

export function normaliseSales(raw: unknown): SalesData {
  const r = rec(raw);
  const sales = arr(r.sales).map(normaliseSale).filter((s): s is Sale => s !== null);
  return { today: str(r.today), sales };
}

// ---------- Reading a sale ----------

/** The settlement date the seller recorded, or the one on the accepted offer until they change it. */
export function settlementDate(sale: Sale): string | null {
  return sale.settlement_on ?? sale.offer_settlement_date;
}

export function isSettled(sale: Sale): boolean {
  return sale.settlement_completed_at !== null;
}

export function addressedCount(conditions: Condition[]): { addressed: number; total: number } {
  return { addressed: conditions.filter((c) => c.status === "satisfied" || c.status === "waived").length, total: conditions.length };
}

export function allAddressed(conditions: Condition[]): boolean {
  const { addressed, total } = addressedCount(conditions);
  return total > 0 && addressed === total;
}

export type StepState = "done" | "current" | "upcoming";
export type Step = { key: string; label: string; state: StepState; note: string };

/** Four steps: offer accepted, conditions, unconditional, settlement. Each is shown as the seller has recorded it. */
export function journey(sale: Sale): Step[] {
  const unconditional = sale.unconditional_at !== null;
  const conditionsDone = unconditional || allAddressed(sale.conditions);
  const { addressed, total } = addressedCount(sale.conditions);
  return [
    { key: "accepted", label: "Offer accepted", state: "done", note: "You accepted the offer in VendorHub." },
    {
      key: "conditions",
      label: "Conditions",
      state: conditionsDone ? "done" : "current",
      note: unconditional ? "The sale is marked unconditional." : total === 0 ? "No conditions tracked yet." : `${addressed} of ${total} satisfied or waived.`,
    },
    {
      key: "unconditional",
      label: "Unconditional",
      state: unconditional ? "done" : conditionsDone ? "current" : "upcoming",
      note: unconditional ? "Marked unconditional." : "Your lawyer confirms this. Then you mark it on My listings.",
    },
    {
      key: "settlement",
      label: "Settlement",
      state: isSettled(sale) ? "done" : unconditional ? "current" : "upcoming",
      note: isSettled(sale) ? "Recorded as settled." : "Record it here once your lawyer confirms.",
    },
  ];
}

// ---------- What needs attention ----------

export type Severity = "urgent" | "high" | "medium";
export type Attention = { key: string; severity: Severity; title: string; detail: string; days: number | null };

const SEVERITY_RANK: Record<Severity, number> = { urgent: 3, high: 2, medium: 1 };

function sev(days: number, high: number, medium: number): Severity | null {
  if (days < 0) return "urgent";
  if (days <= high) return "high";
  if (days <= medium) return "medium";
  return null;
}

export function attentionItems(sale: Sale, today: string): Attention[] {
  if (!sale.full || isSettled(sale)) return [];
  const out: Attention[] = [];
  const add = (key: string, severity: Severity, title: string, detail: string, days: number | null) => out.push({ key, severity, title, detail, days });

  if (!sale.tracking) {
    add("start", "medium", "Start tracking this sale", "Track your conditions, deposit, inspection and settlement, and get reminders.", null);
  }

  for (const c of sale.conditions) {
    if (c.status === "not_satisfied") {
      add(`cond:${c.id}`, "urgent", `${c.label} was not satisfied`, "Talk to your lawyer about what happens next. VendorHub cannot tell you how this affects your agreement.", null);
      continue;
    }
    if (c.status !== "pending") continue;
    const d = daysUntil(c.due_on, today);
    if (d === null) {
      if (sale.unconditional_at === null) add(`cond:${c.id}`, "medium", `Add a due date for ${c.label}`, "Reminders need a date. Use the date in your agreement.", null);
      continue;
    }
    const s = sev(d, 3, 7);
    if (s) add(`cond:${c.id}`, s, `${c.label} ${dueText(d)}`, d < 0 ? "Check with your lawyer whether it has been satisfied, waived or needs more time." : "Check progress with your lawyer.", d);
  }

  if (sale.unconditional_at === null && allAddressed(sale.conditions)) {
    add("all-addressed", "high", "All your conditions are addressed", "Ask your lawyer to confirm whether the agreement is now unconditional. Then mark it unconditional from My listings.", null);
  }

  const dep = daysUntil(sale.deposit_expected_on, today);
  if (dep !== null && sale.deposit_received_at === null) {
    const s = dep < 0 ? "high" : dep <= 3 ? "medium" : null;
    if (s) add("deposit", s, dep < 0 ? "Your recorded deposit date has passed" : `Deposit ${dueText(dep)}`, "Deposits go to your lawyer's trust account. Check with your lawyer whether it has arrived, then record it here.", dep);
  }

  const ins = daysUntil(sale.inspection_on, today);
  if (ins !== null && sale.inspection_done_at === null) {
    const s = ins < 0 ? "high" : ins <= 3 ? "medium" : null;
    if (s) add("inspection", s, ins < 0 ? "Your recorded inspection date has passed" : `Pre-settlement inspection ${dueText(ins)}`, "Record it here once it has happened.", ins);
  }

  const set = daysUntil(settlementDate(sale), today);
  if (set !== null) {
    const s = sev(set, 3, 7);
    if (s) {
      add("settlement", s, set < 0 ? "Your settlement date has passed" : `Settlement ${dueText(set)}`,
        set < 0 ? "If settlement has completed, record it here. If not, check with your lawyer." : "Check the final steps with your lawyer.", set);
    }
  }
  return sortAttention(out);
}

export function sortAttention(items: Attention[]): Attention[] {
  return [...items].sort(
    (a, b) => SEVERITY_RANK[b.severity] - SEVERITY_RANK[a.severity] || (a.days ?? 9999) - (b.days ?? 9999) || a.title.localeCompare(b.title) || a.key.localeCompare(b.key),
  );
}

export type SaleAttention = { sale: Sale; item: Attention };

/** Every item needing attention across all of the seller's sales, most urgent first. */
export function attentionAcross(sales: Sale[], today: string): SaleAttention[] {
  const all = sales.flatMap((sale) => attentionItems(sale, today).map((item) => ({ sale, item })));
  return all.sort(
    (a, b) => SEVERITY_RANK[b.item.severity] - SEVERITY_RANK[a.item.severity] || (a.item.days ?? 9999) - (b.item.days ?? 9999) || a.sale.listing_title.localeCompare(b.sale.listing_title) || a.item.key.localeCompare(b.item.key),
  );
}

export const SALE_DISCLAIMER =
  "VendorHub records the dates and statuses you enter. It does not check them, and it does not decide whether your agreement is unconditional or whether settlement has happened. Your lawyer does. This is general information, not legal advice. Deposits are paid to your lawyer's trust account, never through VendorHub.";

export const UUID_PATTERN = UUID_RE;
