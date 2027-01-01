// src/lib/crm/recommendations.ts
// The recommended actions engine, as plain rules. No database or browser code, so every rule
// can be tested. It only suggests. Nothing here sends anything to a buyer.
// Every recommendation says why it appears, and goes away by itself when the reason no longer applies.
import { computeScore, levelLabel, type Signal } from "./interest";

export type Priority = "urgent" | "high" | "medium" | "low" | "positive";
export type Category = "buyers" | "property" | "offers" | "marketing";

export const PRIORITY_RANK: Record<Priority, number> = { urgent: 4, high: 3, medium: 2, low: 1, positive: 0 };
export const PRIORITY_LABELS: Record<Priority, string> = { urgent: "Urgent", high: "High", medium: "Medium", low: "Low", positive: "Good news" };
export const CATEGORY_LABELS: Record<Category, string> = { buyers: "Buyers", property: "Property", offers: "Offers", marketing: "Marketing" };

/** Packs that get the marketing performance suggestions. Change this list to change who sees them. */
export const ADVANCED_TIERS: readonly string[] = ["pro", "elite"];
export const ON_MARKET: readonly string[] = ["live", "under_offer"];
const ENDED: readonly string[] = ["sold", "withdrawn"];

export const UNANSWERED_HOURS = 24;
export const MIN_PHOTOS = 6;
export const MIN_VIEWS_FOR_CONVERSION = 60;
export const MIN_VIEWERS_FOR_FEEDBACK = 5;

export type Rec = {
  key: string;
  listingId: string;
  listingTitle: string;
  category: Category;
  priority: Priority;
  title: string;
  detail: string;
  action: string;
  href: string;
  evidence: string[];
  /** Changes when the situation changes. A dismissed item comes back when this changes. */
  fingerprint: string;
  advanced: boolean;
};

export type OfferFact = {
  id: string;
  buyer_id: string;
  status: string;
  expires_at: string | null;
  proposed_by: string;
  created_at: string;
  amount: number;
  unconditional_at: string | null;
  fell_through_at: string | null;
  is_counter: boolean;
};
type Waiting = { contact_id: string; since: string };
type At = { contact_id: string; at: string };

export type Facts = {
  unanswered_native: Waiting[];
  unanswered_external: Waiting[];
  seller_last_message: At[];
  recent_attended: At[];
  offers: OfferFact[];
  upcoming_sessions: number;
  pending_requests: number;
  views_14d: number;
  enquiries_14d: number;
  enquiries_total: number;
  attended_30d: number;
  offers_total: number;
  photos: number;
};

const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" ? (v as Record<string, unknown>) : {});
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const num = (v: unknown): number => {
  if (typeof v === "number" && Number.isFinite(v)) return v;
  if (typeof v === "string" && v.trim() !== "" && Number.isFinite(Number(v))) return Number(v);
  return 0;
};

/** Tidies what the database returns. Missing or odd values become zeros and empty lists. */
export function normaliseFacts(raw: unknown): Facts {
  const r = rec(raw);
  const waiting = (v: unknown): Waiting[] => arr(v).map((x) => ({ contact_id: str(rec(x).contact_id), since: str(rec(x).since) })).filter((x) => x.contact_id && x.since);
  const at = (v: unknown): At[] => arr(v).map((x) => ({ contact_id: str(rec(x).contact_id), at: str(rec(x).at) })).filter((x) => x.contact_id && x.at);
  return {
    unanswered_native: waiting(r.unanswered_native),
    unanswered_external: waiting(r.unanswered_external),
    seller_last_message: at(r.seller_last_message),
    recent_attended: at(r.recent_attended),
    offers: arr(r.offers)
      .map((x): OfferFact => {
        const o = rec(x);
        return {
          id: str(o.id),
          buyer_id: str(o.buyer_id),
          status: str(o.status),
          expires_at: str(o.expires_at) || null,
          proposed_by: str(o.proposed_by),
          created_at: str(o.created_at),
          amount: num(o.amount),
          unconditional_at: str(o.unconditional_at) || null,
          fell_through_at: str(o.fell_through_at) || null,
          is_counter: o.is_counter === true,
        };
      })
      .filter((o) => o.id),
    upcoming_sessions: num(r.upcoming_sessions),
    pending_requests: num(r.pending_requests),
    views_14d: num(r.views_14d),
    enquiries_14d: num(r.enquiries_14d),
    enquiries_total: num(r.enquiries_total),
    attended_30d: num(r.attended_30d),
    offers_total: num(r.offers_total),
    photos: num(r.photos),
  };
}

export type ReadinessItem = { id: string; label: string; status: string; action: string; maxAgeDays?: number | null; latestIssuedOn?: string | null };
export type ReadinessInfo = {
  eligible: boolean;
  blockers: { id: string; label: string; action: string }[];
  items: ReadinessItem[];
};
export type BuyerInput = { contactId: string; signals: Signal[]; overrideActive: boolean };

export type ListingInput = {
  id: string;
  title: string;
  status: string;
  packTier: string;
  publishedAt: string | null;
  readyToBuy: boolean;
  readiness: ReadinessInfo;
  facts: Facts;
  buyers: BuyerInput[];
  /** Names by contact id, for registered buyers and email contacts. */
  names: Record<string, string>;
  /** Documents buyers must be approved for, only because the listing hides its street address. */
  gatedDocuments?: { id: string; label: string }[];
  /** Email contacts the seller has confirmed are the same person as a registered buyer. */
  links?: { nativeId: string; externalId: string }[];
  /** When the seller replied by email to each email contact. */
  externalReplies?: { contact_id: string; at: string }[];
};

const MS_HOUR = 3_600_000;
const MS_DAY = 86_400_000;

function nzDay(t: number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(t));
}

export function waitText(hours: number): string {
  if (hours < 1) return "less than an hour";
  if (hours < 48) return `${Math.floor(hours)} hour${Math.floor(hours) === 1 ? "" : "s"}`;
  return `${Math.floor(hours / 24)} days`;
}

export function agoText(days: number): string {
  if (days <= 0) return "today";
  return days === 1 ? "yesterday" : `${days} days ago`;
}

const money = (n: number) => "$" + Math.round(n).toLocaleString("en-NZ");

/** Days until a document passes its age limit, or null if it is not tracked or has no date. */
export function daysUntilExpiry(maxAgeDays: number | null | undefined, issuedOn: string | null | undefined, now: Date): number | null {
  if (!maxAgeDays || !issuedOn || !/^\d{4}-\d{2}-\d{2}$/.test(issuedOn)) return null;
  const t = Date.parse(issuedOn + "T00:00:00Z");
  if (!Number.isFinite(t)) return null;
  return maxAgeDays - Math.floor((now.getTime() - t) / MS_DAY);
}

export function buildListingRecs(input: ListingInput, now: Date = new Date()): Rec[] {
  if (ENDED.includes(input.status)) return [];
  const f = input.facts;
  const out: Rec[] = [];
  const onMarket = ON_MARKET.includes(input.status);
  const advanced = ADVANCED_TIERS.includes(input.packTier);
  const nowMs = now.getTime();
  const name = (id: string) => input.names[id] ?? "A buyer";
  const hoursSince = (iso: string) => (nowMs - Date.parse(iso)) / MS_HOUR;
  const daysSince = (iso: string) => Math.floor((nowMs - Date.parse(iso)) / MS_DAY);
  const base = `/account/listings/${input.id}`;

  const make = (
    key: string, category: Category, priority: Priority, title: string, detail: string, action: string, href: string,
    evidence: string[], fingerprint: string, isAdvanced = false,
  ): Rec => ({ key, listingId: input.id, listingTitle: input.title, category, priority, title, detail, action, href, evidence, fingerprint, advanced: isAdvanced });

  // ---------- Offers ----------
  if (onMarket) {
    for (const o of f.offers) {
      const who = name(o.buyer_id);
      if (o.status === "submitted" && !o.fell_through_at) {
        if (o.proposed_by === "buyer") {
          const exp = o.expires_at ? Date.parse(o.expires_at) : NaN;
          const left = Number.isFinite(exp) ? (exp - nowMs) / MS_HOUR : null;
          let priority: Priority = "urgent";
          let detail = `${money(o.amount)}.`;
          if (left !== null && left <= 0) {
            priority = "high";
            detail += " This offer has passed its expiry time. Decline it, or ask the buyer to send a new one.";
          } else if (left !== null && left <= 24) detail += ` It expires in ${Math.max(1, Math.ceil(left))} hour${Math.ceil(left) <= 1 ? "" : "s"}.`;
          else if (left !== null) detail += ` It expires in ${Math.ceil(left / 24)} days.`;
          out.push(make(`offer_review:${o.id}`, "offers", priority, `Review the offer from ${who}`, detail, "Review the offer", "/account/offers",
            [`${who} made an offer of ${money(o.amount)}`, "It is waiting for your answer"], `${o.id}:${o.status}:${o.amount}`));
        } else {
          out.push(make(`offer_waiting:${o.id}`, "offers", "high", `Waiting for ${who} to answer your counter-offer`, `Your counter-offer of ${money(o.amount)} is with the buyer.`, "Check the negotiation", "/account/offers",
            [`You countered at ${money(o.amount)}`, "The buyer has not yet responded"], `${o.id}:${o.status}:${o.amount}`));
        }
      } else if (o.status === "accepted" && !o.unconditional_at && !o.fell_through_at) {
        out.push(make(`offer_accepted:${o.id}`, "offers", "high", `Next steps for the accepted offer from ${who}`,
          "Speak to your lawyer about the agreement. Mark the sale unconditional in Offers once every condition is met.", "Open offers", "/account/offers",
          [`You accepted ${money(o.amount)} from ${who}`, "It is not yet marked unconditional"], `${o.id}:${o.status}`));
      }
    }
    const fell = f.offers.filter((o) => o.fell_through_at && hoursSince(o.fell_through_at) <= 14 * 24);
    if (input.status === "live" && fell.length > 0) {
      const latest = fell.map((o) => o.fell_through_at as string).sort().slice(-1)[0];
      const others = input.buyers.filter((b) => !fell.some((o) => o.buyer_id === b.contactId)).length;
      out.push(make("offer_fell_through", "offers", "high", "Re-engage other interested buyers", "A sale fell through recently, so your property is back on the market.", "See your buyers", "/account/contacts",
        [`An accepted offer fell through ${agoText(daysSince(latest))}`, `${others} other registered buyer${others === 1 ? " has" : "s have"} contacted you`], latest));
    }
  }

  // ---------- Buyers ----------
  if (onMarket) {
    const perBuyer = new Map<string, Rec[]>();
    const addBuyer = (id: string, r: Rec) => perBuyer.set(id, [...(perBuyer.get(id) ?? []), r]);
    const lastSeller = new Map(f.seller_last_message.map((m) => [m.contact_id, Date.parse(m.at)]));
    const extReply = new Map<string, number>();
    for (const r of input.externalReplies ?? []) {
      const t = Date.parse(r.at);
      if (Number.isFinite(t)) extReply.set(r.contact_id, Math.max(extReply.get(r.contact_id) ?? -Infinity, t));
    }
    const links = input.links ?? [];
    const externalsOf = (nativeId: string) => links.filter((l) => l.nativeId === nativeId).map((l) => l.externalId);
    const nativesOf = (externalId: string) => links.filter((l) => l.externalId === externalId).map((l) => l.nativeId);
    // A reply sent through either channel counts as a reply to the same person, once the seller has confirmed it is them.
    const repliedAfter = (id: string, iso: string) => {
      const best = Math.max(lastSeller.get(id) ?? -Infinity, ...externalsOf(id).map((x) => extReply.get(x) ?? -Infinity));
      return best > Date.parse(iso);
    };
    const nativeRepliedAfter = (externalId: string, iso: string) => nativesOf(externalId).some((n) => (lastSeller.get(n) ?? -Infinity) > Date.parse(iso));
    const linkedContext = (externalId: string): string[] => {
      const native = nativesOf(externalId)[0];
      if (!native) return [];
      const lines = [`You confirmed this is the same person as ${name(native)}, a registered buyer`];
      const buyer = input.buyers.find((b) => b.contactId === native);
      if (buyer) {
        const s = computeScore(buyer.signals, now);
        if (s.level !== "none") lines.push(`Their level as a registered buyer is ${levelLabel(s.level)}`);
      }
      return lines;
    };

    for (const w of f.unanswered_native) {
      const h = hoursSince(w.since);
      if (!Number.isFinite(h)) continue;
      if (repliedAfter(w.contact_id, w.since)) continue;
      const late = h >= UNANSWERED_HOURS;
      out.push(make(`buyer_unanswered:native:${w.contact_id}`, "buyers", "high", late ? `${name(w.contact_id)} is still waiting for a reply` : `New message from ${name(w.contact_id)}`,
        `Waiting ${waitText(h)}.`, "Reply", `/account/contacts/${input.id}/native/${w.contact_id}`, [`Their last message has had no reply for ${waitText(h)}`], w.since));
    }
    for (const w of f.unanswered_external) {
      const h = hoursSince(w.since);
      if (!Number.isFinite(h)) continue;
      if (nativeRepliedAfter(w.contact_id, w.since)) continue;
      const late = h >= UNANSWERED_HOURS;
      out.push(make(`buyer_unanswered:external:${w.contact_id}`, "buyers", "high", late ? `${name(w.contact_id)} is still waiting for a reply` : `New email enquiry from ${name(w.contact_id)}`,
        `Waiting ${waitText(h)}.`, "Reply", `/account/messages/external/${w.contact_id}`, [`Their last email has had no reply for ${waitText(h)}`, ...linkedContext(w.contact_id)], w.since));
    }

    const offerBuyers = new Set(f.offers.filter((o) => ["submitted", "accepted"].includes(o.status) && !o.fell_through_at).map((o) => o.buyer_id));
    for (const a of f.recent_attended) {
      if (offerBuyers.has(a.contact_id) || repliedAfter(a.contact_id, a.at)) continue;
      addBuyer(a.contact_id, make(`viewing_followup:${a.contact_id}`, "buyers", "high", `Follow up with ${name(a.contact_id)} after their viewing`, "Ask what they thought and whether they have any questions.", "Open their profile",
        `/account/contacts/${input.id}/native/${a.contact_id}`, [`They attended a viewing ${agoText(daysSince(a.at))}`, "You have not messaged them since"], a.at));
    }

    for (const b of input.buyers) {
      const s = computeScore(b.signals, now);
      const profile = `/account/contacts/${input.id}/native/${b.contactId}`;
      const who = name(b.contactId);
      const times = b.signals.map((x) => Math.min(Date.parse(x.happened_at), nowMs)).filter(Number.isFinite);
      const lastIso = times.length ? new Date(Math.max(...times)).toISOString() : "";
      const active = s.stage !== "none";

      const missed = b.signals.filter((x) => x.signal === "viewing" && x.state === "missed" && hoursSince(x.happened_at) <= 7 * 24);
      if (missed.length > 0) {
        const at = missed.map((x) => x.happened_at).sort().slice(-1)[0];
        const later = b.signals.some((x) => x.signal === "viewing" && ["upcoming", "attended", "unrecorded"].includes(x.state ?? "") && Date.parse(x.happened_at) > Date.parse(at));
        if (!later) addBuyer(b.contactId, make(`viewing_missed:${b.contactId}`, "buyers", "low", `Offer ${who} another viewing time`, "They booked a viewing but did not come.", "Open their profile", profile, [`Missed a viewing ${agoText(daysSince(at))}`], at));
      }

      if (s.level === "hot" && !active && !b.overrideActive) {
        addBuyer(b.contactId, make(`buyer_hot:${b.contactId}`, "buyers", "high", `Contact ${who}: strong interest`, "Their activity puts them at the top of your buyers.", "Open their profile", profile,
          s.items.filter((i) => i.points > 0).sort((x, y) => y.points - x.points).slice(0, 4).map((i) => i.text), `hot:${lastIso}`));
      }

      const docTimes = (kinds: string[]) => b.signals.filter((x) => x.signal === "document" && kinds.includes(x.label ?? "") && hoursSince(x.happened_at) <= 14 * 24);
      const lim = docTimes(["lim"]);
      const building = docTimes(["building_report"]);
      if (lim.length > 0 && building.length > 0 && !active) {
        const at = [...lim, ...building].map((x) => x.happened_at).sort().slice(-1)[0];
        if (!repliedAfter(b.contactId, at)) addBuyer(b.contactId, make(`buyer_due_diligence:${b.contactId}`, "buyers", "medium", `${who} has looked at the LIM and building report`, "Ask whether they have any questions about the property.", "Open their profile", profile,
          ["Document access was authorised for the LIM and building report in the last 14 days", "That does not show they read them"], at));
      }
      const agree = docTimes(["draft_sale_agreement", "sale_purchase_agreement"]);
      if (agree.length > 0 && !active) {
        const at = agree.map((x) => x.happened_at).sort().slice(-1)[0];
        if (!repliedAfter(b.contactId, at)) addBuyer(b.contactId, make(`buyer_agreement:${b.contactId}`, "buyers", "high", `${who} has the draft sale agreement`, "They may be getting ready to make an offer. Make sure they know how to send it through VendorHub.", "Open their profile", profile,
          ["Document access was authorised for the draft sale agreement in the last 14 days"], at));
      }

      const days = new Set(b.signals.filter((x) => x.signal === "viewing" && x.state === "attended").map((x) => nzDay(Date.parse(x.happened_at))));
      if (days.size >= 2 && !b.signals.some((x) => x.signal === "offer")) {
        addBuyer(b.contactId, make(`buyer_repeat_viewings:${b.contactId}`, "buyers", "high", `${who} has been to ${days.size} viewings`, "Ask whether they are thinking about making an offer.", "Open their profile", profile, [`Attended viewings on ${days.size} different days`, "No offer yet"], `viewings:${days.size}`));
      }

      const baseScore = Math.min(100, s.categories.reduce((n, c) => n + c.points, 0));
      const d = s.decay.daysSinceActivity;
      if (baseScore >= 40 && d !== null && d >= 14 && d <= 60 && s.level !== "hot" && !active && !b.overrideActive) {
        addBuyer(b.contactId, make(`buyer_quiet:${b.contactId}`, "buyers", "medium", `Consider reconnecting with ${who}`, `They showed real interest but have been quiet for ${d} days.`, "Open their profile", profile, [`Last activity ${d} days ago`, "Earlier activity was enough for a warm level or higher"], `quiet:${lastIso}`));
      }
    }
    for (const list of perBuyer.values()) out.push(...list.sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] || a.key.localeCompare(b.key)).slice(0, 2));
  }

  // ---------- Property readiness ----------
  const r = input.readiness;
  const handled = new Set<string>();
  const infoPack = `${base}/information-pack`;
  for (const i of r.items) {
    const fp = `${i.id}:${i.status}`;
    if (i.status === "missing" && (i.id === "lim" || i.id === "title")) {
      handled.add(i.id);
      out.push(make(`doc_missing:${i.id}`, "property", "high", `Add your ${i.label}`, i.action, "Open information pack", infoPack, [`${i.label} has not been uploaded`], fp));
    } else if (i.status === "out_of_date") {
      handled.add(i.id);
      out.push(make(`doc_out_of_date:${i.id}`, "property", "high", `Replace your out-of-date ${i.label}`, "Upload a newer copy so buyers see a current one.", "Open information pack", infoPack, [`${i.label} is past the age limit in VendorHub's standard`], fp));
    } else if (i.status === "needs_review") {
      handled.add(i.id);
      out.push(make(`doc_needs_review:${i.id}`, "property", "high", `Finish the privacy review for your ${i.label}`, "Buyers cannot see it until you complete the review.", "Open information pack", infoPack, [`${i.label} is uploaded but not yet reviewed`], fp));
    }
  }
  const rest = r.blockers.filter((b) => !handled.has(b.id));
  if (rest.length > 0) {
    out.push(make("pack_incomplete", "property", "medium", `Finish your information pack (${rest.length} thing${rest.length === 1 ? "" : "s"} left)`,
      "Buyers look for these documents, and they are needed for the Ready to buy badge.", "Open information pack", infoPack, rest.slice(0, 6).map((b) => `${b.label}: ${b.action}`), rest.map((b) => b.id).sort().join(",")));
  }
  for (const i of r.items) {
    if (i.status !== "ready") continue;
    const left = daysUntilExpiry(i.maxAgeDays, i.latestIssuedOn, now);
    if (left !== null && left >= 0 && left <= 30) {
      out.push(make(`doc_expiring:${i.id}`, "property", "medium", `Your ${i.label} ${left === 0 ? "reaches its age limit today" : `reaches its age limit in ${left} day${left === 1 ? "" : "s"}`}`,
        "Order an updated copy so it stays current.", "Open information pack", infoPack, [`VendorHub treats it as out of date after ${i.maxAgeDays} days`], `${i.id}:${i.latestIssuedOn}`));
    }
  }
  if (r.eligible && input.readyToBuy && onMarket) {
    out.push(make("badge_active", "property", "positive", "Your Ready to buy badge is showing", "Mention it in your marketing, and keep your documents current.", "Open information pack", infoPack, ["Every requirement is met"], "badge"));
  }

  // ---------- Documents that need approval because the address is hidden ----------
  const gated = input.gatedDocuments ?? [];
  if (gated.length > 0) {
    const n = gated.length;
    const shown = gated.slice(0, 6);
    out.push(make("doc_address_gated", "property", onMarket ? "high" : "medium",
      n === 1 ? "1 document needs your approval before buyers can download it" : `${n} documents need your approval before buyers can download them`,
      "Your listing hides its street address and these documents show it, so buyers must message you and be approved one by one. A copy with the address removed from the file lets them download it straight away.",
      "Open information pack", infoPack,
      ["Your listing hides its street address", ...shown.map((g) => `${g.label} shows the street address`), ...(n > shown.length ? [`and ${n - shown.length} more`] : [])],
      gated.map((g) => g.id.slice(0, 8)).sort().join(",").slice(0, 190)));
  }

  // ---------- Listing performance ----------
  if (onMarket || ["draft", "pending_review", "rejected", "payment_hold"].includes(input.status)) {
    if (f.photos < MIN_PHOTOS) {
      out.push(make("few_photos", "marketing", "medium", "Add more photos", `Your listing has ${f.photos} photo${f.photos === 1 ? "" : "s"}. More photos give buyers more to go on.`, "Edit listing", `${base}/edit`, [`${f.photos} photos, and we suggest at least ${MIN_PHOTOS}`], `photos:${f.photos}`));
    }
  }
  if (input.status === "live" && input.publishedAt) {
    const days = daysSince(input.publishedAt);
    if (days >= 3 && f.upcoming_sessions === 0) {
      out.push(make("no_open_home", "marketing", "medium", "Schedule a viewing session", "No open homes or private viewing sessions are coming up.", "Open viewings", `${base}/viewings`, [`Live for ${days} days`, "No upcoming sessions"], `sessions:${f.upcoming_sessions}`));
    }
    if (advanced) {
      if (days >= 14 && f.enquiries_total === 0 && f.views_14d < MIN_VIEWS_FOR_CONVERSION) {
        out.push(make("no_enquiries", "marketing", "medium", `No enquiries yet after ${days} days`, "Consider checking your photos, headline and where you are advertising.", "Open insights", `${base}/insights`, [`${f.views_14d} views in the last 14 days`, "No enquiries so far"], `enquiries:${f.enquiries_total}`, true));
      }
      if (f.views_14d >= MIN_VIEWS_FOR_CONVERSION && f.enquiries_14d * 50 < f.views_14d) {
        out.push(make("views_low_enquiries", "marketing", "medium", "Lots of views, few enquiries", "Consider reviewing your description, photos and asking price.", "Open insights", `${base}/insights`, [`${f.views_14d} views and ${f.enquiries_14d} enquir${f.enquiries_14d === 1 ? "y" : "ies"} in 14 days`], `views:${Math.floor(f.views_14d / 20)}`, true));
      }
      if (f.attended_30d >= MIN_VIEWERS_FOR_FEEDBACK && f.offers_total === 0) {
        out.push(make("viewings_no_offers", "marketing", "medium", `${f.attended_30d} buyers have viewed but none has made an offer`, "Consider asking them for feedback.", "Open your buyers", "/account/contacts", [`${f.attended_30d} buyers attended in the last 30 days`, "No offers yet"], `attended:${f.attended_30d}`, true));
      }
    }
  }
  return out;
}

export function sortRecs(recs: Rec[]): Rec[] {
  return [...recs].sort((a, b) => PRIORITY_RANK[b.priority] - PRIORITY_RANK[a.priority] || a.category.localeCompare(b.category) || a.title.localeCompare(b.title) || a.key.localeCompare(b.key));
}

// ---------- Seller choices (done, snooze, dismiss) ----------

export type RecState = { listing_id: string; rec_key: string; fingerprint: string; status: "completed" | "dismissed" | "snoozed"; until: string | null };
export type HiddenRec = Rec & { hiddenBy: RecState["status"]; until: string | null };

/**
 * A recommendation the seller has dealt with stays hidden only while nothing about it has changed.
 * If the reason changes (a new message, a new document date), it comes back. A snooze also ends on its date.
 */
export function applyStates(recs: Rec[], states: RecState[], now: Date = new Date()): { visible: Rec[]; hidden: HiddenRec[] } {
  const byKey = new Map(states.map((s) => [`${s.listing_id}|${s.rec_key}`, s]));
  const visible: Rec[] = [];
  const hidden: HiddenRec[] = [];
  for (const r of recs) {
    const s = byKey.get(`${r.listingId}|${r.key}`);
    const same = !!s && s.fingerprint === r.fingerprint;
    const snoozeOn = !!s && s.status === "snoozed" && !!s.until && Date.parse(s.until) > now.getTime();
    if (s && same && (s.status !== "snoozed" || snoozeOn)) hidden.push({ ...r, hiddenBy: s.status, until: s.until });
    else visible.push(r);
  }
  return { visible: sortRecs(visible), hidden: sortRecs(hidden) as HiddenRec[] };
}

export function countByPriority(recs: Rec[]): Record<Priority, number> {
  const c: Record<Priority, number> = { urgent: 0, high: 0, medium: 0, low: 0, positive: 0 };
  for (const r of recs) c[r.priority]++;
  return c;
}

export const SNOOZE_DAYS: readonly number[] = [1, 3, 7];
export const STATE_ACTIONS = ["completed", "dismissed", "snoozed", "clear"] as const;
export type StateAction = (typeof STATE_ACTIONS)[number];
export const KEY_RE = /^[a-z0-9_:-]{1,120}$/;

export const RECOMMENDATION_NOTE =
  "These are suggestions from what has happened on your listings. Nothing is sent to a buyer unless you send it yourself. Dismissed items come back if the situation changes.";

