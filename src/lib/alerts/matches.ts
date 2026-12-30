import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { priceLabel, summaryLine } from "@/lib/marketplace/format";
import { sanitizeFilters } from "./filters";
import type { AlertHome } from "./types";

// Finds homes published in a time window that match an alert's filters.
// Reads the listings table directly (not the search view), so a home that was
// just published is never missed while the view is catching up.

const LIVE = ["live", "under_offer"];
const toSlug = (s: string) => s.toLowerCase().trim().replace(/\s+/g, "-");

type Row = {
  id: string;
  slug: string | null;
  headline: string | null;
  formatted_address: string | null;
  street_address: string | null;
  suburb: string | null;
  region: string | null;
  bedrooms: number | null;
  bathrooms: number | null;
  parking: number | null;
  method_of_sale: string | null;
  asking_price: number | string | null;
  price_text: string | null;
  display_address_masked: boolean | null;
};

export async function findNewMatches(
  rawFilters: unknown,
  sinceIso: string,
  untilIso: string,
  limit = 5
): Promise<{ total: number; homes: AlertHome[] }> {
  const f = sanitizeFilters(rawFilters);

  let q = supabaseAdmin
    .from("listings")
    .select(
      "id, slug, headline, formatted_address, street_address, suburb, region, bedrooms, bathrooms, parking, " +
        "method_of_sale, asking_price, price_text, display_address_masked",
      { count: "exact" }
    )
    .in("status", LIVE)
    .gt("published_at", sinceIso)
    .lte("published_at", untilIso);

  if (f.suburb) q = q.ilike("suburb", f.suburb);
  if (f.beds != null) q = q.gte("bedrooms", f.beds);
  if (f.baths != null) q = q.gte("bathrooms", f.baths);
  if (f.minPrice != null) q = q.gte("asking_price", f.minPrice);
  if (f.maxPrice != null) q = q.lte("asking_price", f.maxPrice);
  if (f.minFloor != null) q = q.gte("floor_area_sqm", f.minFloor);
  if (f.minLand != null) q = q.gte("land_area_sqm", f.minLand);
  if (f.propertyType) q = q.eq("property_type", f.propertyType);
  if (f.readyToBuy) q = q.eq("ready_to_buy", true);
  if (f.q) {
    const term = f.q.replace(/[^\p{L}\p{N} ]/gu, " ").replace(/\s+/g, " ").trim();
    if (term) q = q.or(`headline.ilike.%${term}%,description.ilike.%${term}%,suburb.ilike.%${term}%`);
  }

  const { data, error, count } = await q.order("published_at", { ascending: false }).limit(limit);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as Row[];
  if (rows.length === 0) return { total: 0, homes: [] };

  const ids = rows.map((r) => r.id);
  const covers = new Map<string, string>();
  const { data: media } = await supabaseAdmin
    .from("listing_media")
    .select("listing_id, public_url")
    .in("listing_id", ids)
    .eq("is_cover", true);
  ((media ?? []) as { listing_id: string; public_url: string | null }[]).forEach((m) => {
    if (m.public_url) covers.set(m.listing_id, m.public_url);
  });

  const homes: AlertHome[] = rows.map((r) => {
    // Hidden street addresses stay hidden: suburb and region only
    const masked = r.display_address_masked !== false;
    const area = [r.suburb, r.region].filter(Boolean).join(", ");
    const location = masked ? area : r.formatted_address ?? r.street_address ?? area;
    const price = priceLabel({
      method: r.method_of_sale,
      askingPrice: r.asking_price == null ? null : Number(r.asking_price),
      priceText: r.price_text,
      beoAmount: null,
      tenderCloseAt: null,
    });
    const path =
      r.slug && r.region && r.suburb ? `/listings/${toSlug(r.region)}/${toSlug(r.suburb)}/${r.slug}` : "/buy";
    return {
      id: r.id,
      title: r.headline ?? location,
      location,
      price,
      facts: summaryLine(r.bedrooms, r.bathrooms, r.parking),
      path,
      photo: covers.get(r.id) ?? null,
    };
  });

  return { total: count ?? homes.length, homes };
}
