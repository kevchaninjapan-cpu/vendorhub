import { supabaseAdmin } from "../supabase/admin";
import { getAklRecordByAddress, searchAklAddresses } from "./aucklandRepository";

const STREET_STOPWORDS = new Set([
  "road", "rd", "avenue", "ave", "street", "st",
  "lane", "ln", "place", "pl", "drive", "dr",
  "crescent", "cres", "court", "ct", "terrace", "tce",
  "close", "way", "rise", "park", "parade", "pde",
  "grove", "grv", "highway", "hwy",
]);

const AUCKLAND_HINTS = /auckland|akl|remuera|ellerslie|epsom|grey lynn|western springs|ponsonby|mt eden|mount eden|takapuna|devonport|herne bay|parnell|newmarket|onehunga|mt albert|mount albert|sandringham|mt roskill|mount roskill|otahuhu|papakura|manukau|botany|howick|pakuranga|glen innes|glendowie|st heliers|mission bay|orakei|kohimarama/i;

export function normaliseAddress(address: string): string {
  const cleaned = address
    .trim()
    .toLowerCase()
    .replace(/(\r\n|\r|\n)+/g, " ")
    .replace(/[,.]/g, "")
    .replace(/\s+/g, " ");

  const tokens = cleaned.split(" ").filter(Boolean);
  const filtered = tokens.filter((t) => !STREET_STOPWORDS.has(t));
  return filtered.join(" ");
}

export type ResolveResult = {
  unitId: string | null;
  aklKey: string | null;
  matchType:
    | "exact"
    | "fuzzy"
    | "auckland_exact"
    | "auckland_fuzzy"
    | "no_match";
};

/**
 * Resolve address -> LINZ unit_of_property_id OR Auckland rate_account_key
 */
export async function resolveUnitIdFromAddress(
  address: string,
): Promise<ResolveResult> {
  const norm = normaliseAddress(address);

  // If Auckland address, try Auckland first
  if (AUCKLAND_HINTS.test(address)) {
    const akl = await getAklRecordByAddress(address);
    if (akl) {
      return {
        unitId: null,
        aklKey: akl.rate_account_key,
        matchType: akl.address_norm === norm ? "auckland_exact" : "auckland_fuzzy",
      };
    }
  }

  // 1. Exact match in DVR address map
  const { data: exact } = await supabaseAdmin
    .from("nz_address_property_map")
    .select("unit_of_property_id")
    .eq("address_norm", norm)
    .maybeSingle();

  if (exact?.unit_of_property_id) {
    return { unitId: exact.unit_of_property_id, aklKey: null, matchType: "exact" };
  }

  // 2. Fuzzy match on DVR situation_name
  const words = norm.split(" ").filter((w) => w.length > 1);
  if (words.length >= 2) {
    const pattern = "%" + words.join("%") + "%";
    const { data: fuzzy } = await supabaseAdmin
      .from("nz_dvr_114085")
      .select("unit_of_property_id")
      .ilike("situation_name", pattern)
      .not("capital_value", "is", null)
      .limit(1);

    if (fuzzy && fuzzy.length > 0) {
      return { unitId: fuzzy[0].unit_of_property_id, aklKey: null, matchType: "fuzzy" };
    }
  }

  // 3. Auckland Council fallback (any address)
  const akl = await getAklRecordByAddress(address);
  if (akl) {
    return {
      unitId: null,
      aklKey: akl.rate_account_key,
      matchType: akl.address_norm === norm ? "auckland_exact" : "auckland_fuzzy",
    };
  }

  return { unitId: null, aklKey: null, matchType: "no_match" };
}

export type AddressSuggestion = {
  unit_of_property_id: string | null;
  akl_key: string | null;
  situation_name: string;
  capital_value: number | null;
  source: string;
};

/**
 * Search addresses for autocomplete.
 *
 * Speed: the LINZ (DVR) and Auckland Council searches are started together instead
 * of one after the other, so a search that has to fall back to Auckland no longer
 * waits for two round trips. Which answer is used has not changed:
 *   - Auckland-looking query: Auckland results if there are any, otherwise LINZ.
 *   - Any other query: LINZ results if there are any, otherwise Auckland.
 */
export async function searchAddresses(
  query: string,
  limit = 10,
): Promise<AddressSuggestion[]> {
  const norm = normaliseAddress(query);
  const words = norm.split(" ").filter((w) => w.length > 1);
  if (words.length < 1) return [];

  const pattern = "%" + words.join("%") + "%";
  const isAucklandQuery = AUCKLAND_HINTS.test(query);

  const [dvrRows, aklRows] = await Promise.all([
    supabaseAdmin
      .from("nz_dvr_114085")
      .select("unit_of_property_id, situation_name, capital_value")
      .ilike("situation_name", pattern)
      .not("capital_value", "is", null)
      .limit(limit)
      .then(({ data }) => data ?? []),
    // A failure here must not throw away good LINZ results
    searchAklAddresses(query, limit).catch(() => []),
  ]);

  const dvr: AddressSuggestion[] = dvrRows.map((r) => ({
    unit_of_property_id: r.unit_of_property_id,
    akl_key: null,
    situation_name: r.situation_name,
    capital_value: r.capital_value,
    source: "LINZ_DVR",
  }));

  const akl: AddressSuggestion[] = aklRows.map((r) => ({
    unit_of_property_id: null,
    akl_key: r.rate_account_key,
    situation_name: r.formatted_address ?? "",
    capital_value: r.cv,
    source: "AUCKLAND_COUNCIL",
  }));

  if (isAucklandQuery && akl.length > 0) return akl;
  if (dvr.length > 0) return dvr;
  return akl;
}
