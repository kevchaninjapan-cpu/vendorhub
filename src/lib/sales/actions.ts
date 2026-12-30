"use server";

// src/lib/sales/actions.ts
//
// Sale stages after an offer is accepted. These only update VendorHub;
// the legal sale and purchase agreement is handled by lawyers.
// The rules (seller only, one sale at a time) are enforced in the database.

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { emailUser, listingInfo, notifyAutoDeclined } from "@/lib/email/notify";

export type SaleResult = { ok: true } | { ok: false; error: string };

async function getSupabase() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          try {
            toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch { /* ignore in RSC */ }
        },
      },
    },
  );
}

const admin = () => supabaseAdmin as unknown as SupabaseClient;

const MESSAGES: Record<string, string> = {
  AUTH_REQUIRED: "Please sign in first.",
  NOT_SELLER: "Only the seller can do this.",
  OFFER_NOT_FOUND: "That offer no longer exists.",
  OFFER_NOT_ACCEPTED: "This offer isn't an accepted sale in progress. Refresh to see the latest.",
  ALREADY_SOLD: "This sale is already marked unconditional.",
  LISTING_NOT_FOUND: "That listing no longer exists.",
  LISTING_NOT_ON_MARKET: "Only live or under offer listings can be marked sold.",
  USE_ACCEPTED_OFFER: "You have an accepted offer on this listing. Confirm it as unconditional, or mark it as fallen through first.",
  AMOUNT_INVALID: "Please enter a valid sale price, or leave it blank.",
};

function friendly(msg: string): string {
  for (const key of Object.keys(MESSAGES)) if (msg.includes(key)) return MESSAGES[key];
  return "Something went wrong. Please try again.";
}

const money = (n: number) => "NZ$" + Number(n).toLocaleString("en-NZ");

async function signedIn() {
  const supabase = await getSupabase();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

/** Buyers with open offers that the database will decline when the listing sells. */
async function openOfferBuyers(listingId: string, exclude?: string): Promise<string[]> {
  const { data } = await admin().from("offers").select("buyer_id").eq("listing_id", listingId).eq("status", "submitted");
  const ids = ((data ?? []) as { buyer_id: string }[]).map((r) => r.buyer_id).filter((id) => id !== exclude);
  return Array.from(new Set(ids));
}

async function refresh(listingId: string) {
  try {
    await admin().rpc("refresh_listings_search");
  } catch { /* non-fatal */ }
  revalidatePath("/account/listings");
  revalidatePath("/account/offers");
  // Update the public listing page now, rather than waiting up to 5 minutes
  const info = await listingInfo(listingId);
  if (info && info.publicPath !== "/buy") revalidatePath(info.publicPath);
}

type OfferRow = { listing_id: string; buyer_id: string; amount: number };

async function getOffer(offerId: string): Promise<OfferRow | null> {
  const { data } = await admin().from("offers").select("listing_id, buyer_id, amount").eq("id", offerId).maybeSingle();
  return (data as OfferRow | null) ?? null;
}

export async function confirmUnconditional(offerId: string): Promise<SaleResult> {
  try {
    const { supabase, user } = await signedIn();
    if (!user) return { ok: false, error: MESSAGES.AUTH_REQUIRED };
    const offer = await getOffer(offerId);
    const others = offer ? await openOfferBuyers(offer.listing_id, offer.buyer_id) : [];

    const { error } = await supabase.rpc("confirm_unconditional", { p_offer_id: offerId });
    if (error) return { ok: false, error: friendly(error.message) };

    if (offer) {
      const info = await listingInfo(offer.listing_id);
      if (info) {
        await emailUser({
          userId: offer.buyer_id,
          subject: `Sale confirmed unconditional - ${info.title}`,
          heading: "The seller has confirmed the sale is unconditional",
          lines: [
            `The seller has marked your ${money(offer.amount)} purchase of ${info.title} as unconditional.`,
            "Your lawyer or conveyancer will guide you through to settlement.",
          ],
          buttonLabel: "View your offers",
          path: "/account/offers",
          label: "sale.unconditional",
        });
      }
      if (others.length > 0) await notifyAutoDeclined(others, offer.listing_id);
      await refresh(offer.listing_id);
    }
    return { ok: true };
  } catch (e) {
    console.error("[sales] confirmUnconditional", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export async function saleFellThrough(offerId: string, reason?: string): Promise<SaleResult> {
  try {
    const { supabase, user } = await signedIn();
    if (!user) return { ok: false, error: MESSAGES.AUTH_REQUIRED };
    const offer = await getOffer(offerId);
    const why = (reason ?? "").trim().slice(0, 500);

    const { error } = await supabase.rpc("sale_fell_through", { p_offer_id: offerId, p_reason: why || null });
    if (error) return { ok: false, error: friendly(error.message) };

    if (offer) {
      const info = await listingInfo(offer.listing_id);
      if (info) {
        await emailUser({
          userId: offer.buyer_id,
          subject: `Sale not going ahead - ${info.title}`,
          heading: "The seller has marked the sale as not going ahead",
          lines: [
            `The seller has marked the accepted ${money(offer.amount)} offer on ${info.title} as not going ahead.`,
            why ? `Reason: ${why}` : "",
            "If you think this is a mistake, contact the seller or your lawyer.",
          ],
          buttonLabel: "View your offers",
          path: "/account/offers",
          label: "sale.fell_through",
        });
      }
      await refresh(offer.listing_id);
    }
    return { ok: true };
  } catch (e) {
    console.error("[sales] saleFellThrough", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export async function markSoldOutside(listingId: string, price: number | null): Promise<SaleResult> {
  try {
    if (price !== null && (!Number.isFinite(price) || price <= 0 || price > 1_000_000_000)) {
      return { ok: false, error: MESSAGES.AMOUNT_INVALID };
    }
    const { supabase, user } = await signedIn();
    if (!user) return { ok: false, error: MESSAGES.AUTH_REQUIRED };
    const others = await openOfferBuyers(listingId);

    const { error } = await supabase.rpc("mark_sold_outside", { p_listing_id: listingId, p_price: price });
    if (error) return { ok: false, error: friendly(error.message) };

    if (others.length > 0) await notifyAutoDeclined(others, listingId);
    await refresh(listingId);
    return { ok: true };
  } catch (e) {
    console.error("[sales] markSoldOutside", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}