// src/lib/alerts/filters.ts
// Cleans, describes and compares the search filters saved with an alert.
// Used by the browser (button), the save route, the account page and the daily job,
// so the same rules apply everywhere. Nothing here touches the database.

import { filtersToSearchParams, type SearchFilters } from "@/lib/marketplace/url";

export const PROPERTY_TYPES = ["house", "apartment", "townhouse", "unit", "section", "lifestyle", "other"] as const;

function int(v: unknown, min: number, max: number): number | undefined {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isFinite(n)) return undefined;
  const r = Math.round(n);
  return r >= min && r <= max ? r : undefined;
}

function text(v: unknown, max: number): string | undefined {
  if (typeof v !== "string") return undefined;
  // No wildcard or list characters, so a saved value can never change how a search is built
  const t = v.replace(/[%_*,()\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
  return t.length > 0 ? t : undefined;
}

/**
 * Keeps only the filters an alert can use, in a fixed order, with safe values.
 * Map area, sort order and page number are never saved.
 */
export function sanitizeFilters(raw: unknown): SearchFilters {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const r = raw as Record<string, unknown>;
  const out: SearchFilters = {};

  const q = text(r.q, 100);
  if (q) out.q = q;
  const suburb = text(r.suburb, 80);
  if (suburb) out.suburb = suburb;

  const beds = int(r.beds, 1, 10);
  if (beds) out.beds = beds;
  const baths = int(r.baths, 1, 10);
  if (baths) out.baths = baths;

  let minPrice = int(r.minPrice, 1, 100_000_000);
  let maxPrice = int(r.maxPrice, 1, 100_000_000);
  if (minPrice && maxPrice && minPrice > maxPrice) [minPrice, maxPrice] = [maxPrice, minPrice];
  if (minPrice) out.minPrice = minPrice;
  if (maxPrice) out.maxPrice = maxPrice;

  const minFloor = int(r.minFloor, 1, 100_000);
  if (minFloor) out.minFloor = minFloor;
  const minLand = int(r.minLand, 1, 10_000_000);
  if (minLand) out.minLand = minLand;

  if (typeof r.propertyType === "string" && (PROPERTY_TYPES as readonly string[]).includes(r.propertyType)) {
    out.propertyType = r.propertyType;
  }
  if (r.readyToBuy === true) out.readyToBuy = true;
  return out;
}

/** Same filters give the same text, so repeats can be spotted. */
export function filtersKey(f: SearchFilters): string {
  return JSON.stringify(sanitizeFilters(f));
}

function money(n: number): string {
  if (n >= 1_000_000) return `$${Number((n / 1_000_000).toFixed(2))}m`;
  return `$${Math.round(n / 1_000)}k`;
}

const TYPE_LABEL: Record<string, string> = {
  house: "House",
  apartment: "Apartment",
  townhouse: "Townhouse",
  unit: "Unit",
  section: "Section",
  lifestyle: "Lifestyle",
  other: "Other",
};

/** Plain-language summary, e.g. "Remuera \u00B7 3+ beds \u00B7 up to $1.5m". */
export function describeFilters(input: SearchFilters): string {
  const f = sanitizeFilters(input);
  const parts: string[] = [];
  if (f.suburb) parts.push(f.suburb);
  if (f.q) parts.push(`\u201C${f.q}\u201D`);
  if (f.propertyType) parts.push(TYPE_LABEL[f.propertyType] ?? f.propertyType);
  if (f.beds) parts.push(`${f.beds}+ beds`);
  if (f.baths) parts.push(`${f.baths}+ baths`);
  if (f.minPrice && f.maxPrice) parts.push(`${money(f.minPrice)}\u2013${money(f.maxPrice)}`);
  else if (f.minPrice) parts.push(`from ${money(f.minPrice)}`);
  else if (f.maxPrice) parts.push(`up to ${money(f.maxPrice)}`);
  if (f.minFloor) parts.push(`${f.minFloor}+ m\u00B2 floor`);
  if (f.minLand) parts.push(`${f.minLand}+ m\u00B2 land`);
  if (f.readyToBuy) parts.push("Ready to buy");
  return parts.length > 0 ? parts.join(" \u00B7 ") : "All new homes";
}

/** Link to /buy with these filters applied, newest first. */
export function filtersToBuyHref(input: SearchFilters): string {
  const params = filtersToSearchParams({ ...sanitizeFilters(input), sort: "newest" });
  const qs = params.toString();
  return qs ? `/buy?${qs}` : "/buy";
}
