"use server";
// src/lib/listings/location-actions.ts
//
// Lets a seller change two things on a listing that is already submitted or
// live, without taking it off the market:
//   1. whether the street address is shown publicly
//   2. the exact map position (a small move only, so a listing can't be
//      shifted to another area without review)

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { distanceMetres, isInNz, pointFromGeom } from "./geom";

export type LocationResult = { ok: true; linkChanged: boolean } | { ok: false; error: string };

const EDITABLE = ["pending_review", "live", "under_offer", "payment_hold"];
const MAX_MOVE_M = 300;
const UUID = /^[0-9a-f-]{36}$/i;

const toSlug = (s: string) => s.toLowerCase().trim().replace(/\s+/g, "-");

async function getSupabase() {
  const cookieStore = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          /* ignore in RSC */
        }
      },
    },
  });
}

type Row = {
  id: string;
  member_id: string;
  status: string;
  geom: unknown;
  slug: string | null;
  region: string | null;
  suburb: string | null;
};

const pathOf = (r: { slug: string | null; region: string | null; suburb: string | null }) =>
  r.slug && r.region && r.suburb ? `/listings/${toSlug(r.region)}/${toSlug(r.suburb)}/${r.slug}` : null;

export async function updateListingLocation(
  listingId: string,
  input: { showAddress: boolean; lat: number | null; lng: number | null }
): Promise<LocationResult> {
  try {
    if (!UUID.test(listingId)) return { ok: false, error: "That listing no longer exists." };
    if (typeof input?.showAddress !== "boolean") return { ok: false, error: "Please choose whether to show your address." };

    const supabase = await getSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "Please sign in first." };

    const { data } = await supabase
      .from("listings")
      .select("id, member_id, status, geom, slug, region, suburb")
      .eq("id", listingId)
      .maybeSingle();
    const row = data as Row | null;
    if (!row || row.member_id !== user.id) return { ok: false, error: "You can only change your own listings." };
    if (!EDITABLE.includes(row.status)) {
      return { ok: false, error: "This listing isn't on the market, so its location can't be changed." };
    }

    const update: Record<string, unknown> = { display_address_masked: !input.showAddress };

    if (input.lat != null || input.lng != null) {
      const next = { lat: Number(input.lat), lng: Number(input.lng) };
      if (!Number.isFinite(next.lat) || !Number.isFinite(next.lng) || !isInNz(next)) {
        return { ok: false, error: "That map position isn't valid. Please move the pin again." };
      }
      const current = pointFromGeom(row.geom);
      if (current && distanceMetres(current, next) > MAX_MOVE_M) {
        return {
          ok: false,
          error: `You can move the pin up to ${MAX_MOVE_M} m. If your home is further away than that, please contact us.`,
        };
      }
      update.geom = `SRID=4326;POINT(${next.lng} ${next.lat})`;
    }

    const { data: saved, error } = await supabase
      .from("listings")
      .update(update)
      .eq("id", listingId)
      .eq("member_id", user.id)
      .select("slug, region, suburb");
    if (error) {
      console.error("[location] update failed:", error);
      return { ok: false, error: "We couldn't save your changes. Please try again." };
    }
    const after = ((saved ?? []) as { slug: string | null; region: string | null; suburb: string | null }[])[0];
    if (!after) return { ok: false, error: "We couldn't save your changes. Please try again." };

    // The map and search results read from the search view
    try {
      await (supabaseAdmin as unknown as { rpc: (fn: string) => PromiseLike<unknown> }).rpc("refresh_listings_search");
    } catch {
      /* non-fatal */
    }

    const before = pathOf(row);
    const now = pathOf(after);
    for (const p of [before, now, "/buy", "/account/listings", `/account/listings/${listingId}/location`]) {
      if (p) revalidatePath(p);
    }
    return { ok: true, linkChanged: Boolean(before && now && before !== now) };
  } catch (e) {
    console.error("[location] updateListingLocation", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
