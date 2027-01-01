import "server-only";
import { contactDb, getBuyerContacts } from "./buyer-contacts-server";
import {
  confirmedLinks,
  findDuplicates,
  isContactKind,
  mergeTimelines,
  summarise,
  UUID_RE,
  type ActivitySummary,
  type ContactLink,
  type MatchRow,
  type Suggestion,
  type TimelineEvent,
  type TimelineRow,
} from "./activity";

// Server-side reads for the buyer activity timeline and duplicate suggestions.
// Everything goes through the signed-in seller's own session. The database functions
// check that the listing and the contact belong to that seller.

type Db = Awaited<ReturnType<typeof contactDb>>["db"];

export type ContactActivity = {
  events: TimelineEvent[];
  summary: ActivitySummary;
  linked: { kind: string; id: string; name: string }[];
  failed: boolean;
};

const EMPTY_SUMMARY: ActivitySummary = {
  messagesFromBuyer: 0,
  enquiries: 0,
  viewingsAttended: 0,
  viewingsMissed: 0,
  viewingsBooked: 0,
  offers: 0,
  documentAccess: 0,
};

async function timelineFor(db: Db, listing: string, kind: string, id: string): Promise<{ rows: TimelineRow[]; failed: boolean }> {
  const { data, error } = await db.rpc("vh_contact_timeline", { p_listing: listing, p_kind: kind, p_contact: id });
  if (error) {
    console.error("[activity] timeline failed:", error.message);
    return { rows: [], failed: true };
  }
  return { rows: (data ?? []) as TimelineRow[], failed: false };
}

async function linksFor(db: Db, listing: string): Promise<{ links: ContactLink[]; failed: boolean }> {
  const { data, error } = await db.from("vh_contact_links").select("a_kind, a_id, b_kind, b_id, status").eq("listing_id", listing);
  if (error) {
    console.error("[activity] links failed:", error.message);
    return { links: [], failed: true };
  }
  return { links: (data ?? []) as ContactLink[], failed: false };
}

export async function getContactActivity(listing: string, kind: string, id: string): Promise<ContactActivity> {
  const empty: ContactActivity = { events: [], summary: EMPTY_SUMMARY, linked: [], failed: true };
  if (!UUID_RE.test(listing) || !UUID_RE.test(id) || !isContactKind(kind)) return empty;

  const { db } = await contactDb();
  const [own, linkResult, directory] = await Promise.all([timelineFor(db, listing, kind, id), linksFor(db, listing), getBuyerContacts()]);

  const names = new Map<string, string>();
  for (const r of directory.rows) if (r.listing_id === listing) names.set(`${r.kind}:${r.contact_id}`, r.display_name);

  const linked = confirmedLinks(linkResult.links, kind, id)
    .slice(0, 5)
    .map((l) => ({ kind: l.kind, id: l.id, name: names.get(`${l.kind}:${l.id}`) ?? "Linked contact" }));

  const parts: { via: string | null; rows: TimelineRow[] }[] = [{ via: null, rows: own.rows }];
  let failed = own.failed || linkResult.failed;
  for (const l of linked) {
    const t = await timelineFor(db, listing, l.kind, l.id);
    failed = failed || t.failed;
    parts.push({ via: l.name, rows: t.rows });
  }

  const events = mergeTimelines(parts);
  return { events, summary: summarise(events), linked, failed };
}

export type DuplicateGroup = { listingId: string; title: string; suggestions: Suggestion[] };

const MAX_LISTINGS_CHECKED = 20;

export async function getDuplicateGroups(): Promise<{ groups: DuplicateGroup[]; failed: boolean }> {
  const { rows, listings } = await getBuyerContacts();
  const { db } = await contactDb();

  const perListing = new Map<string, number>();
  for (const r of rows) perListing.set(r.listing_id, (perListing.get(r.listing_id) ?? 0) + 1);

  const groups: DuplicateGroup[] = [];
  let failed = false;
  const candidates = listings.filter((l) => (perListing.get(l.id) ?? 0) >= 2).slice(0, MAX_LISTINGS_CHECKED);

  for (const l of candidates) {
    const [match, linkResult] = await Promise.all([db.rpc("vh_contact_match_data", { p_listing: l.id }), linksFor(db, l.id)]);
    if (match.error) {
      console.error("[activity] match data failed:", match.error.message);
      failed = true;
      continue;
    }
    failed = failed || linkResult.failed;
    const suggestions = findDuplicates((match.data ?? []) as MatchRow[], linkResult.links);
    if (suggestions.length > 0) groups.push({ listingId: l.id, title: l.headline ?? l.formatted_address ?? "Property", suggestions });
  }
  return { groups, failed };
}
