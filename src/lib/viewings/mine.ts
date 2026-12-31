import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type { SupabaseClient } from "@supabase/supabase-js";

// A buyer's own booked viewings across every listing, for the My viewings page
// and the account overview. Read on the server for the signed-in buyer only.
// Hidden street addresses stay hidden: only the suburb is returned for them.

export type MyViewing = {
  id: string;
  listingId: string;
  kind: "open_home" | "private";
  start: string;
  end: string;
  notes: string | null;
  title: string;
  /** Street address when the owner shows it, otherwise suburb and region */
  location: string;
  hidden: boolean;
  /** Link to the listing, or null once it is no longer on the market */
  path: string | null;
};

type ViewingRow = { id: string; listing_id: string; open_home_id: string | null; slot_starts_at: string | null };
type HomeRow = {
  id: string;
  kind: "open_home" | "private";
  starts_at: string;
  ends_at: string;
  slot_minutes: number | null;
  notes: string | null;
  cancelled_at: string | null;
};
type ListingRow = {
  id: string;
  slug: string | null;
  region: string | null;
  suburb: string | null;
  headline: string | null;
  formatted_address: string | null;
  display_address_masked: boolean | null;
  status: string;
};

const LIVE = ["live", "under_offer"];
const toSlug = (s: string) => s.toLowerCase().trim().replace(/\s+/g, "-");
const unique = (a: string[]) => Array.from(new Set(a));

export async function getMyViewings(userId: string): Promise<{ upcoming: MyViewing[]; past: MyViewing[] }> {
  const empty = { upcoming: [] as MyViewing[], past: [] as MyViewing[] };
  try {
    const db = supabaseAdmin as unknown as SupabaseClient;
    const { data: vrows } = await db
      .from("viewings")
      .select("id, listing_id, open_home_id, slot_starts_at")
      .eq("buyer_id", userId)
      .eq("status", "booked")
      .order("created_at", { ascending: false })
      .limit(100);
    const rows = (vrows ?? []) as ViewingRow[];
    if (rows.length === 0) return empty;

    const homeIds = unique(rows.map((r) => r.open_home_id).filter((x): x is string => !!x));
    const listingIds = unique(rows.map((r) => r.listing_id));
    const [{ data: homes }, { data: listings }] = await Promise.all([
      db.from("listing_open_homes").select("id, kind, starts_at, ends_at, slot_minutes, notes, cancelled_at").in("id", homeIds),
      db
        .from("listings")
        .select("id, slug, region, suburb, headline, formatted_address, display_address_masked, status")
        .in("id", listingIds),
    ]);
    const homeById = new Map(((homes ?? []) as HomeRow[]).map((h) => [h.id, h]));
    const listingById = new Map(((listings ?? []) as ListingRow[]).map((l) => [l.id, l]));

    const items: MyViewing[] = [];
    for (const r of rows) {
      const h = r.open_home_id ? homeById.get(r.open_home_id) : undefined;
      const l = listingById.get(r.listing_id);
      if (!h || !l || h.cancelled_at) continue;

      let start = h.starts_at;
      let end = h.ends_at;
      if (h.kind === "private" && r.slot_starts_at) {
        start = r.slot_starts_at;
        end = new Date(new Date(r.slot_starts_at).getTime() + (h.slot_minutes ?? 20) * 60_000).toISOString();
      }

      const hidden = l.display_address_masked !== false;
      const area = [l.suburb, l.region].filter(Boolean).join(", ");
      const live = LIVE.includes(l.status) && l.slug && l.region && l.suburb;
      items.push({
        id: r.id,
        listingId: l.id,
        kind: h.kind,
        start,
        end,
        notes: h.notes,
        title: l.headline ?? (hidden ? (l.suburb ? `Home in ${l.suburb}` : "Home for sale") : l.formatted_address ?? "Home for sale"),
        location: hidden ? area : l.formatted_address ?? area,
        hidden,
        path: live ? `/listings/${toSlug(l.region!)}/${toSlug(l.suburb!)}/${l.slug}` : null,
      });
    }

    const now = Date.now();
    const upcoming = items.filter((v) => new Date(v.end).getTime() > now).sort((a, b) => a.start.localeCompare(b.start));
    const past = items
      .filter((v) => new Date(v.end).getTime() <= now)
      .sort((a, b) => b.start.localeCompare(a.start))
      .slice(0, 20);
    return { upcoming, past };
  } catch (e) {
    console.error("[my-viewings] failed:", e);
    return empty;
  }
}
