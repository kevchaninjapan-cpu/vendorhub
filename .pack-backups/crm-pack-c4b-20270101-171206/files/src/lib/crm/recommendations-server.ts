import "server-only";
import { contactDb, getBuyerContacts } from "./buyer-contacts-server";
import { badgeReadiness } from "../documents/readiness";
import { effectiveKind, OWNERSHIP_TYPES, type Ownership, type PackDoc } from "../documents/register";
import { isOverrideActive, groupSignals, type OverrideRow, type Signal } from "./interest";
import { applyStates, buildListingRecs, normaliseFacts, type HiddenRec, type ListingInput, type ReadinessInfo, type Rec, type RecState } from "./recommendations";

// Gathers what the recommendations are built from. Everything goes through the signed-in seller's own
// session. The database functions check that each listing belongs to that seller.

type ListingRow = {
  id: string; headline: string | null; formatted_address: string | null; status: string; pack_tier: string; published_at: string | null;
  ownership_type: string | null; property_type: string | null; disclosures: Record<string, unknown> | null; ready_to_buy: boolean | null;
};
type DocRow = PackDoc & { visibility: string };
type StateRow = { listing_id: string; rec_key: string; fingerprint: string; status: RecState["status"]; until_at: string | null };
type OverrideRecord = OverrideRow & { listing_id: string; kind: string; contact_id: string };

export type RecommendationResult = { visible: Rec[]; hidden: HiddenRec[]; failed: boolean; skipped: number; listingCount: number };

const MAX_LISTINGS = 20;

export async function getRecommendations(): Promise<RecommendationResult> {
  const { db, user } = await contactDb();
  const empty: RecommendationResult = { visible: [], hidden: [], failed: true, skipped: 0, listingCount: 0 };

  const [listingRes, verification, overrideRes, stateRes, directory] = await Promise.all([
    db.from("listings")
      .select("id, headline, formatted_address, status, pack_tier, published_at, ownership_type, property_type, disclosures, ready_to_buy")
      .eq("member_id", user.id)
      .in("status", ["draft", "pending_review", "rejected", "payment_hold", "live", "under_offer"])
      .order("updated_at", { ascending: false })
      .limit(MAX_LISTINGS),
    db.from("verifications").select("status").eq("user_id", user.id).order("created_at", { ascending: false }).limit(1).maybeSingle(),
    db.from("vh_interest_overrides").select("listing_id, kind, contact_id, level, reason, expires_at").eq("kind", "native"),
    db.from("vh_recommendation_state").select("listing_id, rec_key, fingerprint, status, until_at"),
    getBuyerContacts(),
  ]);
  if (listingRes.error) {
    console.error("[recommendations] listings failed:", listingRes.error.message);
    return empty;
  }

  const listings = (listingRes.data ?? []) as ListingRow[];
  const sellerVerified = (verification.data as { status?: string } | null)?.status === "approved";
  const overrides = (overrideRes.data ?? []) as OverrideRecord[];
  const states: RecState[] = ((stateRes.data ?? []) as StateRow[]).map((s) => ({ listing_id: s.listing_id, rec_key: s.rec_key, fingerprint: s.fingerprint, status: s.status, until: s.until_at }));
  const names: Record<string, string> = {};
  for (const c of directory.rows) if (c.kind !== "manual") names[c.contact_id] = c.display_name;

  let failed = !!overrideRes.error || !!stateRes.error || directory.failed;
  let skipped = 0;

  const perListing = await Promise.all(
    listings.map(async (l): Promise<Rec[]> => {
      const [factsRes, signalsRes, docsRes] = await Promise.all([
        db.rpc("vh_seller_facts", { p_listing: l.id }),
        db.rpc("vh_listing_signals", { p_listing: l.id }),
        db.from("listing_documents").select("id, doc_type, doc_kind, visibility, privacy_status, issued_on").eq("listing_id", l.id),
      ]);
      // Without the facts or the documents we would be guessing, and a guess could tell a seller something false.
      if (factsRes.error || docsRes.error) {
        console.error("[recommendations] skipped listing:", factsRes.error?.message ?? docsRes.error?.message);
        skipped++;
        failed = true;
        return [];
      }
      if (signalsRes.error) failed = true;

      const docs = (docsRes.data ?? []) as DocRow[];
      const ownership: Ownership = (OWNERSHIP_TYPES as readonly string[]).includes(l.ownership_type ?? "") ? (l.ownership_type as Ownership) : "unknown";
      const r = badgeReadiness({
        docs,
        ownership,
        propertyType: l.property_type,
        weathertightnessDisclosed: l.disclosures?.weathertightness_disclosed === true,
        sellerVerified,
      });
      const latestIssued = (kindId: string): string | null => {
        const dates = docs
          .filter((d) => effectiveKind(d) === kindId && d.privacy_status === "seller_reviewed" && d.visibility !== "private" && !!d.issued_on)
          .map((d) => d.issued_on as string)
          .sort();
        return dates.length > 0 ? dates[dates.length - 1] : null;
      };
      const readiness: ReadinessInfo = {
        eligible: r.eligible,
        blockers: r.blockers.map((b) => ({ id: b.id, label: b.label, action: b.action })),
        items: r.progress.items.map((i) => ({ id: i.kind.id, label: i.kind.label, status: i.status, action: i.action, maxAgeDays: i.kind.maxAgeDays ?? null, latestIssuedOn: latestIssued(i.kind.id) })),
      };

      const bySignal = groupSignals(((signalsRes.data ?? []) as Signal[]));
      const input: ListingInput = {
        id: l.id,
        title: l.headline ?? l.formatted_address ?? "Your listing",
        status: l.status,
        packTier: l.pack_tier,
        publishedAt: l.published_at,
        readyToBuy: l.ready_to_buy === true,
        readiness,
        facts: normaliseFacts(factsRes.data),
        buyers: Array.from(bySignal.entries()).map(([contactId, signals]) => ({
          contactId,
          signals,
          overrideActive: isOverrideActive(overrides.find((o) => o.listing_id === l.id && o.contact_id === contactId) ?? null),
        })),
        names,
      };
      return buildListingRecs(input);
    }),
  );

  const { visible, hidden } = applyStates(perListing.flat(), states);
  return { visible, hidden, failed, skipped, listingCount: listings.length };
}
