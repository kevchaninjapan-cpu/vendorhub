import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import type {
  PublicListing,
  SearchListing,
  SuburbSummary,
} from "@/types/marketplace-public";
import type { SearchFilters } from "./url";

// All public marketplace reads run on the server with the server-only key.
// The public key therefore doesn't need direct access to listing data, so it
// can be closed off (anti-cloning phase 2).
//
// IMPORTANT: the server-only key ignores access rules, so EVERY query here
// must filter to live listings itself. Never return drafts or pending ones.
const LIVE_STATUSES = ["live", "under_offer"];

function db() {
  return supabaseAdmin;
}

function asArray<T>(value: unknown): T[] {
  if (value == null) return [];
  return Array.isArray(value) ? (value as T[]) : [value as T];
}

async function isLiveListing(listingId: string): Promise<boolean> {
  const { data } = await db()
    .from("listings")
    .select("id")
    .eq("id", listingId)
    .in("status", LIVE_STATUSES)
    .maybeSingle();
  return Boolean(data);
}

// Links end in the listing's 6-character code (e.g. "remuera-g8qlru").
// When a link changes (for example the seller hides their street address),
// old links still work: we find the listing by that code instead.
const SHORT_ID_AT_END = /-([a-z0-9]{6})$/;

async function currentSlugFor(oldSlug: string, statuses: string[]): Promise<string | null> {
  const m = SHORT_ID_AT_END.exec(oldSlug);
  if (!m) return null;
  const { data } = await db()
    .from("listings")
    .select("slug")
    .eq("short_id", m[1])
    .in("status", statuses)
    .maybeSingle();
  const slug = (data as { slug: string | null } | null)?.slug ?? null;
  return slug && slug !== oldSlug ? slug : null;
}

// The function filters to live listings and masks hidden addresses.
export async function getListingBySlug(slug: string): Promise<PublicListing | null> {
  const { data, error } = await db().rpc("marketplace_listing_by_slug", { p_slug: slug });
  if (error) return null;
  const rows = asArray<PublicListing>(data);
  if (rows[0]) return rows[0];

  // An older link to the same listing
  const current = await currentSlugFor(slug, LIVE_STATUSES);
  if (!current) return null;
  const { data: again, error: againError } = await db().rpc("marketplace_listing_by_slug", { p_slug: current });
  if (againError) return null;
  return asArray<PublicListing>(again)[0] ?? null;
}

export async function getListingMedia(listingId: string) {
  type MediaRow = {
    id: string;
    public_url: string | null;
    is_cover: boolean;
    sort_order: number;
    type: string;
    caption: string | null;
  };
  if (!(await isLiveListing(listingId))) return [] as MediaRow[];
  const { data } = await db()
    .from("listing_media")
    .select("id, public_url, is_cover, sort_order, type, caption")
    .eq("listing_id", listingId)
    .order("sort_order");
  return (data ?? []) as unknown as MediaRow[];
}

export async function getOpenHomes(listingId: string) {
  type OpenHome = {
    id: string;
    starts_at: string;
    ends_at: string;
    max_attendees: number | null;
  };
  if (!(await isLiveListing(listingId))) return [] as OpenHome[];
  const { data } = await db()
    .from("listing_open_homes")
    .select("id, starts_at, ends_at, max_attendees")
    .eq("listing_id", listingId)
    .is("cancelled_at", null)
    .is("request_id", null)
    .gte("ends_at", new Date().toISOString())
    .order("starts_at");
  return (data ?? []) as unknown as OpenHome[];
}

// The function only counts live listings.
export async function getSuburbSummary(slug: string): Promise<SuburbSummary | null> {
  const { data, error } = await db().rpc("marketplace_suburb_summary", { p_slug: slug });
  if (error) return null;
  const rows = asArray<SuburbSummary>(data);
  return rows[0] ?? null;
}

type SearchRow = {
  id: string;
  short_id: string;
  slug: string;
  status: string;
  pack_tier: "starter" | "pro" | "elite";
  search_rank_boost: number;
  formatted_address: string | null;
  street_address: string | null;
  suburb: string | null;
  region: string | null;
  postcode: string | null;
  property_type: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  parking: number | null;
  floor_area_sqm: number | null;
  land_area_sqm: number | null;
  year_built: number | null;
  method_of_sale: string | null;
  asking_price: number | null;
  price_text: string | null;
  valuation_estimate: number | null;
  ready_to_buy: boolean;
  published_at: string | null;
};

export async function searchListings(f: SearchFilters) {
  const limit = 24;
  const offset = ((f.page ?? 1) - 1) * limit;

  // listings_search only contains live listings; the status filter is a
  // second safeguard in case the view is ever changed.
  let q = db()
    .from("listings_search")
    .select(
      "id, short_id, slug, status, pack_tier, search_rank_boost, " +
        "formatted_address, street_address, suburb, region, postcode, " +
        "property_type, bedrooms, bathrooms, parking, " +
        "floor_area_sqm, land_area_sqm, year_built, " +
        "method_of_sale, asking_price, price_text, valuation_estimate, " +
        "ready_to_buy, published_at",
      { count: "exact" }
    )
    .in("status", LIVE_STATUSES);

  if (f.q && f.q.trim().length > 0) {
    q = q.textSearch("search_doc", f.q.trim(), { type: "plain", config: "english" });
  }
  if (f.suburb) q = q.ilike("suburb", f.suburb);
  if (f.beds != null) q = q.gte("bedrooms", f.beds);
  if (f.baths != null) q = q.gte("bathrooms", f.baths);
  if (f.minPrice != null) q = q.gte("asking_price", f.minPrice);
  if (f.maxPrice != null) q = q.lte("asking_price", f.maxPrice);
  if (f.minFloor != null) q = q.gte("floor_area_sqm", f.minFloor);
  if (f.minLand != null) q = q.gte("land_area_sqm", f.minLand);
  if (f.propertyType) q = q.eq("property_type", f.propertyType);
  if (f.readyToBuy) q = q.eq("ready_to_buy", true);

  switch (f.sort) {
    case "price_asc":
      q = q.order("asking_price", { ascending: true, nullsFirst: false });
      break;
    case "price_desc":
      q = q.order("asking_price", { ascending: false, nullsFirst: false });
      break;
    case "newest":
      q = q.order("published_at", { ascending: false, nullsFirst: false });
      break;
    case "best":
    default:
      q = q
        .order("search_rank_boost", { ascending: false })
        .order("published_at", { ascending: false, nullsFirst: false });
      break;
  }

  q = q.range(offset, offset + limit - 1);

  const { data, error, count } = await q;
  if (error) throw new Error(error.message);

  const rows = (data ?? []) as unknown as SearchRow[];
  const ids = rows.map((r) => r.id);

  // Covers: ids all come from live listings above.
  const cover_map = new Map<string, string>();
  if (ids.length > 0) {
    const { data: media } = await db()
      .from("listing_media")
      .select("listing_id, public_url, is_cover")
      .in("listing_id", ids)
      .eq("is_cover", true);
    ((media ?? []) as { listing_id: string; public_url: string | null }[]).forEach((m) => {
      if (m.public_url) cover_map.set(m.listing_id, m.public_url);
    });
  }

  // Hidden addresses: read the setting live from listings (the search view
  // doesn't carry it). If this read fails, treat every result as hidden.
  const masked_set = new Set<string>();
  if (ids.length > 0) {
    const { data: flags, error: flagError } = await db()
      .from("listings")
      .select("id, display_address_masked")
      .in("id", ids)
      .in("status", LIVE_STATUSES);
    if (flagError) {
      ids.forEach((id) => masked_set.add(id));
    } else {
      const known = new Set<string>();
      ((flags ?? []) as { id: string; display_address_masked: boolean | null }[]).forEach((r) => {
        known.add(r.id);
        if (r.display_address_masked !== false) masked_set.add(r.id);
      });
      ids.forEach((id) => {
        if (!known.has(id)) masked_set.add(id);
      });
    }
  }

  // Positions: the function returns live listings only, rounded to about
  // 100 m where the address is hidden.
  type GeomRow = { id: string; lng: number | null; lat: number | null };
  const geom_map = new Map<string, { lng: number; lat: number }>();
  if (ids.length > 0) {
    const { data: geoms } = await db().rpc("marketplace_listings_geom", { p_ids: ids });
    const geomRows = (Array.isArray(geoms) ? geoms : []) as GeomRow[];
    geomRows.forEach((g) => {
      if (g.lng != null && g.lat != null) geom_map.set(g.id, { lng: g.lng, lat: g.lat });
    });
  }

  let filtered = rows;
  if (f.bbox) {
    const [minLng, minLat, maxLng, maxLat] = f.bbox;
    filtered = rows.filter((r) => {
      const g = geom_map.get(r.id);
      if (!g) return true;
      return g.lng >= minLng && g.lng <= maxLng && g.lat >= minLat && g.lat <= maxLat;
    });
  }

  const results: SearchListing[] = filtered.map((r) => {
    const masked = masked_set.has(r.id);
    return {
      ...r,
      // Hidden addresses never leave the server: suburb and region only
      formatted_address: masked
        ? [r.suburb, r.region].filter(Boolean).join(", ") || null
        : r.formatted_address,
      street_address: masked ? null : r.street_address,
      display_address_masked: masked,
      cover_url: cover_map.get(r.id) ?? null,
      lng: geom_map.get(r.id)?.lng ?? null,
      lat: geom_map.get(r.id)?.lat ?? null,
      total_count: count ?? rows.length,
    };
  });

  const total = count ?? results.length;
  return {
    results,
    total,
    page: f.page ?? 1,
    limit,
    pageCount: Math.ceil(total / limit),
  };
}

export async function listSuburbs(region: string) {
  type SuburbRow = {
    id: string;
    name: string;
    slug: string;
    median_sale_price: number | null;
    active_listings_count: number;
  };
  const { data } = await db()
    .from("suburbs")
    .select("id, name, slug, median_sale_price, active_listings_count")
    .eq("region", region)
    .order("name");
  return (data ?? []) as unknown as SuburbRow[];
}

// ---- Sold listings ------------------------------------------------------------
// A link to a sold home shows a "Sold" page instead of "not found". Only safe,
// public details are read: suburb and region (never the street address), no
// prices and no sale price.

export type SoldListing = {
  id: string;
  slug: string;
  headline: string | null;
  suburb: string | null;
  region: string | null;
  property_type: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  parking: number | null;
  cover_url: string | null;
  sold_at: string | null;
};

export async function getSoldListingBySlug(slug: string): Promise<SoldListing | null> {
  const anyDb = db() as unknown as import("@supabase/supabase-js").SupabaseClient;
  const cols = "id, slug, headline, suburb, region, property_type, bedrooms, bathrooms, parking";
  const { data } = await anyDb.from("listings").select(cols).eq("slug", slug).eq("status", "sold").maybeSingle();
  let row = data as Omit<SoldListing, "cover_url" | "sold_at"> | null;
  if (!row) {
    // An older link to the same listing
    const current = await currentSlugFor(slug, ["sold"]);
    if (current) {
      const { data: again } = await anyDb
        .from("listings")
        .select(cols)
        .eq("slug", current)
        .eq("status", "sold")
        .maybeSingle();
      row = again as Omit<SoldListing, "cover_url" | "sold_at"> | null;
    }
  }
  if (!row) return null;

  const [{ data: cover }, { data: sale }] = await Promise.all([
    anyDb.from("listing_media").select("public_url").eq("listing_id", row.id).eq("is_cover", true).limit(1).maybeSingle(),
    anyDb.from("listing_sales").select("sold_at").eq("listing_id", row.id).is("undone_at", null).maybeSingle(),
  ]);

  return {
    ...row,
    cover_url: (cover as { public_url: string | null } | null)?.public_url ?? null,
    sold_at: (sale as { sold_at: string } | null)?.sold_at ?? null,
  };
}
