// src/lib/crm/interest.ts
// The buyer interest score, as plain rules. No database or browser code, so every
// number can be tested. The score only counts what a buyer has DONE on this
// property (messages, documents they were given access to, viewings, offers).
// It never looks at who the buyer is.
//
// It is a guide for deciding who to follow up first. It does not predict whether
// anyone will buy.

export type Level = "hot" | "warm" | "cold" | "none";

export type Signal = {
  contact_id: string;
  signal: string; // message | document | viewing | viewing_request | offer
  happened_at: string;
  label: string | null; // document kind, or open_home / private for viewings
  state: string | null; // viewing or offer state
  is_counter: boolean | null;
};

export const CAPS = { communications: 20, documents: 25, viewings: 30, intent: 35 } as const;
export type CategoryKey = keyof typeof CAPS;

export const CATEGORY_LABELS: Record<CategoryKey, string> = {
  communications: "Messages",
  documents: "Documents",
  viewings: "Viewings",
  intent: "Offers",
};

const MS_DAY = 86_400_000;
const BURST_MS = 30 * 60_000;

export type Item = { category: CategoryKey; text: string; points: number };
export type CategoryResult = { key: CategoryKey; label: string; points: number; raw: number; cap: number; capped: boolean };
export type Stage = "none" | "offer" | "negotiating" | "accepted";

export type Score = {
  score: number;
  level: Level;
  categories: CategoryResult[];
  items: Item[];
  stage: Stage;
  decay: { factor: number; daysSinceActivity: number | null; exempt: boolean };
  minimumApplied: number | null;
  activityCount: number;
};

export function levelForScore(score: number): Level {
  if (score >= 70) return "hot";
  if (score >= 40) return "warm";
  if (score >= 20) return "cold";
  return "none";
}

export const LEVEL_RANK: Record<Level, number> = { hot: 3, warm: 2, cold: 1, none: 0 };

/** Wording for an automatic level. An override of "none" is called Unclassified instead. */
export function levelLabel(level: Level, source: "automatic" | "override" | "none" = "automatic"): string {
  if (level === "hot") return "Hot";
  if (level === "warm") return "Warm";
  if (level === "cold") return "Cold";
  return source === "override" ? "Unclassified" : "Not enough activity yet";
}

function ms(iso: string): number {
  return Date.parse(iso);
}

function nzDay(t: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(t));
}

export function decayFactor(days: number): number {
  if (days <= 7) return 1;
  if (days <= 14) return 0.9;
  if (days <= 30) return 0.75;
  if (days <= 60) return 0.5;
  if (days <= 90) return 0.25;
  return 0.1;
}

// ---- documents ----

type DocRule = { group: string; label: string; points: number };

const DOC_RULES: Record<string, DocRule> = {
  lim: { group: "lim", label: "LIM report", points: 8 },
  title: { group: "title", label: "Record of title", points: 5 },
  building_report: { group: "building_report", label: "Building report", points: 8 },
  pir: { group: "pir", label: "Council property file", points: 5 },
  seller_disclosure: { group: "seller_disclosure", label: "Seller disclosure", points: 5 },
  draft_sale_agreement: { group: "agreement", label: "Draft sale agreement", points: 10 },
  sale_purchase_agreement: { group: "agreement", label: "Draft sale agreement", points: 10 },
  floor_plan: { group: "floor_plan", label: "Floor plan", points: 2 },
  brochure: { group: "brochure", label: "Property brochure", points: 2 },
  building_consents: { group: "consents", label: "Building consents", points: 4 },
  ccc: { group: "consents", label: "Code compliance certificates", points: 4 },
  resource_consents: { group: "consents", label: "Resource consents", points: 4 },
  rental_appraisal: { group: "rental", label: "Rental appraisal", points: 3 },
  building_insurance: { group: "insurance", label: "Building insurance information", points: 4 },
  utd_disclosure: { group: "body_corporate", label: "Body corporate information", points: 6 },
  body_corp_rules: { group: "body_corporate", label: "Body corporate information", points: 6 },
  body_corp_levies: { group: "body_corporate", label: "Body corporate information", points: 6 },
  body_corp_minutes: { group: "body_corporate", label: "Body corporate information", points: 6 },
  ltmp: { group: "body_corporate", label: "Body corporate information", points: 6 },
  unit_plan: { group: "body_corporate", label: "Body corporate information", points: 6 },
};

const OTHER_DOC_POINTS = 1;
const OTHER_DOC_MAX = 3;

function prettyKind(kind: string): string {
  const t = kind.replace(/_/g, " ").trim();
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : "Document";
}

// ---- the score ----

export function computeScore(signals: Signal[], now: Date = new Date()): Score {
  const nowMs = now.getTime();
  const valid = signals.filter((s) => Number.isFinite(ms(s.happened_at)));
  const items: Item[] = [];
  const add = (category: CategoryKey, text: string, points: number) => items.push({ category, text, points });

  // Messages. Messages sent within 30 minutes of each other count as one, so sending several quickly does not add up.
  const msgTimes = valid
    .filter((s) => s.signal === "message")
    .map((s) => ms(s.happened_at))
    .sort((a, b) => a - b);
  const counted: number[] = [];
  for (const t of msgTimes) if (counted.length === 0 || t - counted[counted.length - 1] >= BURST_MS) counted.push(t);
  const n = counted.length;
  if (n > 0) {
    const table = [8, 4, 3];
    let pts = 0;
    for (let i = 0; i < Math.min(n, 3); i++) pts += table[i];
    pts += Math.max(0, Math.min(n, 8) - 3);
    add("communications", `Wrote to you ${n} time${n === 1 ? "" : "s"}`, pts);
  }

  // Documents. Each kind counts once, however many times it was opened.
  const groups = new Map<string, DocRule>();
  const otherKinds = new Set<string>();
  for (const s of valid) {
    if (s.signal !== "document") continue;
    const kind = (s.label ?? "").trim();
    const rule = DOC_RULES[kind];
    if (rule) groups.set(rule.group, rule);
    else otherKinds.add(kind || "document");
  }
  for (const rule of groups.values()) add("documents", `Document access authorised: ${rule.label}`, rule.points);
  if (otherKinds.size > 0) {
    const k = Math.min(otherKinds.size, OTHER_DOC_MAX);
    add("documents", `Document access authorised: ${k} other document${k === 1 ? "" : "s"}`, k * OTHER_DOC_POINTS);
  }

  // Viewings.
  const viewings = valid.filter((s) => s.signal === "viewing").sort((a, b) => ms(a.happened_at) - ms(b.happened_at));
  const attendedDays = new Set<string>();
  let missedRecently = false;
  for (const v of viewings) {
    const isOpen = v.label === "open_home";
    const name = isOpen ? "an open home" : "a private viewing";
    const state = v.state ?? "unrecorded";
    if (state === "cancelled") {
      add("viewings", `Cancelled ${name}`, 0);
    } else if (state === "missed") {
      add("viewings", `Booked ${name} but did not attend`, 0);
      if (nowMs - ms(v.happened_at) <= 30 * MS_DAY) missedRecently = true;
    } else {
      add("viewings", `Booked ${name}`, isOpen ? 8 : 5);
      if (state === "attended") {
        add("viewings", `Attended ${name}`, isOpen ? 12 : 15);
        attendedDays.add(nzDay(ms(v.happened_at)));
      }
    }
  }
  if (valid.some((s) => s.signal === "viewing_request" && ["pending", "proposed", "confirmed"].includes(s.state ?? ""))) {
    add("viewings", "Asked for a private viewing", 10);
  }
  if (attendedDays.size >= 2) add("viewings", "Attended a second viewing on a different day", 10);
  if (missedRecently) add("viewings", "Missed a viewing in the last 30 days", -5);

  // Offers. Only the furthest stage counts.
  const offers = valid.filter((s) => s.signal === "offer");
  const accepted = offers.some((o) => o.state === "accepted");
  const submitted = offers.filter((o) => o.state === "submitted");
  const negotiating = submitted.length > 0 && (submitted.some((o) => o.is_counter === true) || offers.some((o) => o.state === "countered"));
  let stage: Stage = "none";
  if (accepted) stage = "accepted";
  else if (negotiating) stage = "negotiating";
  else if (submitted.length > 0) stage = "offer";
  if (stage === "accepted") add("intent", "Has an accepted offer", 35);
  else if (stage === "negotiating") add("intent", "Is negotiating an offer", 30);
  else if (stage === "offer") add("intent", "Has an offer in progress", 25);
  else if (offers.length > 0) add("intent", "Made an offer that is no longer active", 0);

  const categories: CategoryResult[] = (Object.keys(CAPS) as CategoryKey[]).map((key) => {
    const raw = Math.max(0, items.filter((i) => i.category === key).reduce((sum, i) => sum + i.points, 0));
    const cap = CAPS[key];
    return { key, label: CATEGORY_LABELS[key], points: Math.min(raw, cap), raw, cap, capped: raw > cap };
  });
  const base = Math.min(100, categories.reduce((sum, c) => sum + c.points, 0));

  // Recent activity. A booked viewing still to come counts as happening now.
  const times = valid.map((s) => Math.min(ms(s.happened_at), nowMs));
  const last = times.length > 0 ? Math.max(...times) : null;
  const days = last === null ? null : Math.max(0, Math.floor((nowMs - last) / MS_DAY));
  const exempt = stage !== "none";
  const factor = exempt || days === null ? 1 : decayFactor(days);
  const decayed = Math.round(base * factor);

  const minimum = stage === "accepted" ? 95 : stage === "negotiating" ? 90 : stage === "offer" ? 80 : null;
  const score = Math.min(100, minimum !== null ? Math.max(decayed, minimum) : decayed);

  return {
    score,
    level: levelForScore(score),
    categories,
    items,
    stage,
    decay: { factor, daysSinceActivity: days, exempt },
    minimumApplied: minimum !== null && decayed < minimum ? minimum : null,
    activityCount: valid.length,
  };
}

/** The two or three things that added the most, in plain words. */
export function topReasons(score: Score, count = 2): string[] {
  return score.items
    .filter((i) => i.points > 0)
    .sort((a, b) => b.points - a.points || a.text.localeCompare(b.text))
    .slice(0, Math.max(0, count))
    .map((i) => i.text);
}

// ---- seller override ----

export type OverrideRow = { level: Level; reason: string | null; expires_at: string | null };
export type Effective = {
  level: Level;
  source: "override" | "automatic" | "none";
  overrideActive: boolean;
  overrideExpired: boolean;
};

export function isOverrideActive(o: OverrideRow | null | undefined, now: Date = new Date()): boolean {
  if (!o) return false;
  if (!o.expires_at) return true;
  const t = ms(o.expires_at);
  return Number.isFinite(t) && t > now.getTime();
}

/** The level the seller sees. An active override wins. The automatic score keeps calculating underneath. */
export function effectiveLevel(auto: Score | null, override: OverrideRow | null | undefined, now: Date = new Date()): Effective {
  if (override && isOverrideActive(override, now)) {
    return { level: override.level, source: "override", overrideActive: true, overrideExpired: false };
  }
  const expired = !!override;
  if (auto) return { level: auto.level, source: "automatic", overrideActive: false, overrideExpired: expired };
  return { level: "none", source: "none", overrideActive: false, overrideExpired: expired };
}

export function groupSignals(signals: Signal[]): Map<string, Signal[]> {
  const m = new Map<string, Signal[]>();
  for (const s of signals) {
    const list = m.get(s.contact_id);
    if (list) list.push(s);
    else m.set(s.contact_id, [s]);
  }
  return m;
}

export type OverrideLevelInput = "auto" | Level;
export const OVERRIDE_LEVELS: readonly OverrideLevelInput[] = ["auto", "hot", "warm", "cold", "none"];
export const OVERRIDE_DAYS: readonly number[] = [7, 14, 30];

export function isOverrideLevel(v: unknown): v is OverrideLevelInput {
  return typeof v === "string" && (OVERRIDE_LEVELS as readonly string[]).includes(v);
}

export function isOverrideDays(v: unknown): v is number | null {
  return v === null || (typeof v === "number" && OVERRIDE_DAYS.includes(v));
}

export const MAX_REASON = 300;

export const SCORE_DISCLAIMER =
  "A guide for deciding who to follow up first. It reflects only what this buyer has done with this property on VendorHub. It does not predict whether they will buy, and it does not look at anything about them personally.";
