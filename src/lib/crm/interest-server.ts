import "server-only";
import { contactDb, getBuyerContacts } from "./buyer-contacts-server";
import {
  computeScore,
  effectiveLevel,
  groupSignals,
  LEVEL_RANK,
  topReasons,
  type Effective,
  type Level,
  type OverrideRow,
  type Score,
  type Signal,
} from "./interest";
import { isContactKind, UUID_RE } from "./activity";

// Server-side reads for the buyer interest score. Everything goes through the signed-in seller's own
// session. The database functions check that the listing and the contact belong to that seller.

type Db = Awaited<ReturnType<typeof contactDb>>["db"];
type OverrideRecord = OverrideRow & { kind: string; contact_id: string; updated_at?: string };

async function signalsFor(db: Db, listing: string): Promise<{ signals: Signal[]; failed: boolean }> {
  const { data, error } = await db.rpc("vh_listing_signals", { p_listing: listing });
  if (error) {
    console.error("[interest] signals failed:", error.message);
    return { signals: [], failed: true };
  }
  return { signals: (data ?? []) as Signal[], failed: false };
}

async function overridesFor(db: Db, listing: string): Promise<{ rows: OverrideRecord[]; failed: boolean }> {
  const { data, error } = await db
    .from("vh_interest_overrides")
    .select("kind, contact_id, level, reason, expires_at, updated_at")
    .eq("listing_id", listing);
  if (error) {
    console.error("[interest] overrides failed:", error.message);
    return { rows: [], failed: true };
  }
  return { rows: (data ?? []) as OverrideRecord[], failed: false };
}

export type ContactInterest = {
  automatic: Score | null; // null for email and manually added contacts, which cannot be scored
  effective: Effective;
  override: OverrideRecord | null;
  failed: boolean;
};

export async function getContactInterest(listing: string, kind: string, id: string): Promise<ContactInterest> {
  const none: ContactInterest = { automatic: null, effective: effectiveLevel(null, null), override: null, failed: true };
  if (!UUID_RE.test(listing) || !UUID_RE.test(id) || !isContactKind(kind)) return none;

  const { db } = await contactDb();
  const [ov, sig] = await Promise.all([overridesFor(db, listing), kind === "native" ? signalsFor(db, listing) : Promise.resolve({ signals: [] as Signal[], failed: false })]);
  const override = ov.rows.find((r) => r.kind === kind && r.contact_id === id) ?? null;
  const automatic = kind === "native" ? computeScore(groupSignals(sig.signals).get(id) ?? []) : null;
  return { automatic, effective: effectiveLevel(automatic, override), override, failed: ov.failed || sig.failed };
}

export type InterestRow = {
  contactId: string;
  name: string;
  level: Level;
  source: Effective["source"];
  score: number;
  reasons: string[];
};
export type InterestGroup = { listingId: string; title: string; rows: InterestRow[] };

const MAX_LISTINGS = 20;

export async function getInterestGroups(): Promise<{ groups: InterestGroup[]; failed: boolean }> {
  const { rows: contacts, listings } = await getBuyerContacts();
  const { db } = await contactDb();

  const native = contacts.filter((c) => c.kind === "native");
  const withBuyers = listings.filter((l) => native.some((c) => c.listing_id === l.id)).slice(0, MAX_LISTINGS);

  const groups: InterestGroup[] = [];
  let failed = false;
  for (const l of withBuyers) {
    const [sig, ov] = await Promise.all([signalsFor(db, l.id), overridesFor(db, l.id)]);
    failed = failed || sig.failed || ov.failed;
    if (sig.failed) continue;
    const bySignal = groupSignals(sig.signals);
    const rows: InterestRow[] = native
      .filter((c) => c.listing_id === l.id)
      .map((c): InterestRow => {
        const auto = computeScore(bySignal.get(c.contact_id) ?? []);
        const override = ov.rows.find((r) => r.kind === "native" && r.contact_id === c.contact_id) ?? null;
        const eff = effectiveLevel(auto, override);
        return { contactId: c.contact_id, name: c.display_name, level: eff.level, source: eff.source, score: auto.score, reasons: topReasons(auto, 2) };
      })
      .sort((a, b) => LEVEL_RANK[b.level] - LEVEL_RANK[a.level] || b.score - a.score || a.name.localeCompare(b.name));
    groups.push({ listingId: l.id, title: l.headline ?? l.formatted_address ?? "Property", rows });
  }
  return { groups, failed };
}
