// src/lib/stripe/server.ts
//
// Stripe payments for listing packs. Server-only code.
// - Prices come from PACKS (src/components/pricing/packs.ts). If the price in
//   Stripe doesn't match, a new one is created automatically, so PACKS stays
//   the one place prices are set.
// - Each listing has its own subscription. The first invoice charges the
//   one-off pack fee plus the first month; after that, the monthly fee.
// - The database only changes after Stripe confirms a payment.

import Stripe from "stripe";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { PACKS, type Pack, type PackId } from "@/components/pricing/packs";
import { amountFromCents, assertPaymentsAllowed, isLiveKey, isMissingResource, stopReasonFor } from "./billing-rules";

/** Subscription states where the seller is paid up (past_due = Stripe is still retrying). */
export const PAID_SUB_STATUSES = new Set(["active", "trialing", "past_due"]);

/** Listing states that are on the market or waiting for review. */
const ON_MARKET = ["pending_review", "live", "under_offer"];

let client: Stripe | null = null;

export function stripe(): Stripe {
  if (!client) {
    const key = process.env.STRIPE_SECRET_KEY;
    if (!key) throw new Error("STRIPE_SECRET_KEY is not set");
    // Live payments stay off until ALLOW_LIVE_PAYMENTS=true is set on purpose.
    assertPaymentsAllowed(key, process.env.ALLOW_LIVE_PAYMENTS);
    client = new Stripe(key);
  }
  return client;
}

export function isLiveMode(): boolean {
  return isLiveKey(process.env.STRIPE_SECRET_KEY);
}

/** Service-role database client without generated types (the billing tables are new). */
export function db(): SupabaseClient {
  return createAdminClient() as unknown as SupabaseClient;
}

export type BillingRow = {
  listing_id: string;
  member_id: string;
  pack_tier: PackId;
  stripe_customer_id: string;
  stripe_subscription_id: string | null;
  stripe_checkout_session_id: string | null;
  status: string;
  paid_at: string | null;
  current_period_end: string | null;
  held_from_status: string | null;
  pay_url: string | null;
  cancel_reason: string | null;
};

export async function getBilling(listingId: string): Promise<BillingRow | null> {
  const { data, error } = await db()
    .from("listing_billing")
    .select("*")
    .eq("listing_id", listingId)
    .maybeSingle();
  if (error) throw new Error(error.message);
  return (data as BillingRow | null) ?? null;
}

/** Only send people back to VendorHub addresses after paying. */
export function checkoutOrigin(requestOrigin: string | null): string {
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "").replace(/\/+$/, "");
  const allowed = new Set([site, "http://localhost:3000"].filter(Boolean));
  if (requestOrigin && (allowed.has(requestOrigin) || /^https:\/\/[a-z0-9-]+\.vercel\.app$/.test(requestOrigin))) {
    return requestOrigin;
  }
  return site || "http://localhost:3000";
}

// ---------- Prices -----------------------------------------------------------

const priceCache = new Map<string, string>();

async function ensurePrice(pack: Pack, kind: "upfront" | "monthly"): Promise<string> {
  const cents = Math.round((kind === "upfront" ? pack.upfront : pack.monthly) * 100);
  const lookupKey = `vh_${pack.id}_${kind}`;
  const cacheKey = `${lookupKey}:${cents}:${isLiveMode() ? "live" : "test"}`;
  const cached = priceCache.get(cacheKey);
  if (cached) return cached;

  const s = stripe();
  const found = await s.prices.list({ lookup_keys: [lookupKey], active: true, limit: 1 });
  const current = found.data[0];
  const shapeOk = kind === "monthly" ? current?.recurring?.interval === "month" : !current?.recurring;
  if (current && current.unit_amount === cents && current.currency === "nzd" && shapeOk) {
    priceCache.set(cacheKey, current.id);
    return current.id;
  }

  const params: Stripe.PriceCreateParams = {
    currency: "nzd",
    unit_amount: cents,
    lookup_key: lookupKey,
    transfer_lookup_key: true,
    product_data: {
      name: kind === "upfront"
        ? `VendorHub ${pack.name} pack - one-off fee (incl. GST)`
        : `VendorHub ${pack.name} pack - monthly fee (incl. GST)`,
    },
  };
  if (kind === "monthly") params.recurring = { interval: "month" };
  const created = await s.prices.create(params);
  priceCache.set(cacheKey, created.id);
  return created.id;
}

// ---------- Customers --------------------------------------------------------

export async function customerIdFor(memberId: string): Promise<string | null> {
  const { data } = await db()
    .from("stripe_customers")
    .select("stripe_customer_id")
    .eq("member_id", memberId)
    .eq("livemode", isLiveMode())
    .maybeSingle();
  return (data as { stripe_customer_id: string } | null)?.stripe_customer_id ?? null;
}

async function getOrCreateCustomer(memberId: string, email?: string): Promise<string> {
  const existing = await customerIdFor(memberId);
  if (existing) return existing;
  const livemode = isLiveMode();
  const customer = await stripe().customers.create(
    { email, metadata: { member_id: memberId } },
    { idempotencyKey: `vh-customer-${memberId}-${livemode ? "live" : "test"}` },
  );
  const { error } = await db()
    .from("stripe_customers")
    .upsert({ member_id: memberId, livemode, stripe_customer_id: customer.id }, { onConflict: "member_id,livemode" });
  if (error) throw new Error(error.message);
  return customer.id;
}

// ---------- Checkout ---------------------------------------------------------

export async function startCheckout(args: {
  listingId: string;
  memberId: string;
  email?: string;
  packTier: PackId;
  origin: string;
}): Promise<string> {
  const pack = PACKS.find((p) => p.id === args.packTier);
  if (!pack) throw new Error("Unknown pack");
  const s = stripe();

  // Reuse an unfinished checkout for the same listing and pack, so a seller
  // who goes back and forth can't end up paying twice.
  const existing = await getBilling(args.listingId);
  if (existing?.status === "checkout" && existing.stripe_checkout_session_id && existing.pack_tier === pack.id) {
    try {
      const open = await s.checkout.sessions.retrieve(existing.stripe_checkout_session_id);
      if (open.status === "open" && open.url) return open.url;
    } catch {
      /* expired or from another mode: make a new one */
    }
  }

  const customer = await getOrCreateCustomer(args.memberId, args.email);
  const [upfront, monthly] = await Promise.all([ensurePrice(pack, "upfront"), ensurePrice(pack, "monthly")]);
  const metadata = { listing_id: args.listingId, member_id: args.memberId, pack_tier: pack.id };

  const session = await s.checkout.sessions.create({
    mode: "subscription",
    customer,
    client_reference_id: args.listingId,
    line_items: [
      { price: upfront, quantity: 1 },
      { price: monthly, quantity: 1 },
    ],
    metadata,
    subscription_data: { metadata },
    success_url: `${args.origin}/api/stripe/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${args.origin}/account/listings/${args.listingId}/edit?payment=cancelled`,
  });
  if (!session.url) throw new Error("Stripe did not return a checkout link");

  // Only records that a checkout was started. Nothing is marked paid here.
  const row: Record<string, unknown> = {
    listing_id: args.listingId,
    member_id: args.memberId,
    pack_tier: pack.id,
    stripe_customer_id: customer,
    stripe_checkout_session_id: session.id,
    updated_at: new Date().toISOString(),
  };
  if (!existing || !PAID_SUB_STATUSES.has(existing.status)) row.status = "checkout";
  const { error } = await db().from("listing_billing").upsert(row, { onConflict: "listing_id" });
  if (error) throw new Error(error.message);

  return session.url;
}

/**
 * Called by the webhook and by the return page after paying (whichever comes
 * first). Safe to run more than once.
 */
export async function fulfilCheckout(sessionId: string): Promise<{ listingId: string | null; paid: boolean }> {
  const s = stripe();
  const session = await s.checkout.sessions.retrieve(sessionId);
  const listingId = session.metadata?.listing_id ?? session.client_reference_id ?? null;
  const memberId = session.metadata?.member_id ?? null;
  const packTier = session.metadata?.pack_tier ?? null;
  if (!listingId || !memberId || !packTier || session.mode !== "subscription") return { listingId, paid: false };

  const paid = session.status === "complete" && session.payment_status !== "unpaid";
  const subId = typeof session.subscription === "string" ? session.subscription : session.subscription?.id ?? null;
  const customerId = typeof session.customer === "string" ? session.customer : session.customer?.id ?? null;
  if (!paid || !subId || !customerId) return { listingId, paid: false };

  const d = db();
  const existing = await getBilling(listingId);
  let moveToReview = false;

  if (existing?.stripe_subscription_id === subId && existing.paid_at) {
    // Already recorded. Still move to review if that step didn't finish (within 30 minutes of paying).
    moveToReview = Date.now() - new Date(existing.paid_at).getTime() < 30 * 60 * 1000;
  } else {
    if (existing?.stripe_subscription_id && existing.stripe_subscription_id !== subId && PAID_SUB_STATUSES.has(existing.status)) {
      // Paid twice for the same listing (two checkout tabs). Stop the extra
      // subscription. Refund the duplicate payment in the Stripe dashboard.
      await s.subscriptions.cancel(subId);
      console.error(`[stripe] Duplicate payment for listing ${listingId}: cancelled ${subId}. Refund it in Stripe.`);
      return { listingId, paid: true };
    }
    const { error } = await d.from("listing_billing").upsert(
      {
        listing_id: listingId,
        member_id: memberId,
        pack_tier: packTier,
        stripe_customer_id: customerId,
        stripe_subscription_id: subId,
        stripe_checkout_session_id: session.id,
        status: "active",
        paid_at: new Date().toISOString(),
        cancel_reason: null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "listing_id" },
    );
    if (error) throw new Error(error.message);
    moveToReview = true;
  }

  await syncSubscription(subId);

  if (moveToReview) {
    const { error } = await d
      .from("listings")
      .update({ status: "pending_review", rejected_reason: null })
      .eq("id", listingId)
      .in("status", ["draft", "rejected"]);
    if (error) throw new Error(error.message);
  }
  return { listingId, paid: true };
}

// ---------- Keeping listings in step with payments ---------------------------

function periodEndOf(sub: Stripe.Subscription): number | null {
  const item = sub.items?.data?.[0] as unknown as { current_period_end?: number } | undefined;
  const legacy = sub as unknown as { current_period_end?: number };
  return item?.current_period_end ?? legacy.current_period_end ?? null;
}

/**
 * Stops the monthly fee for a listing the seller is withdrawing. Safe to call
 * more than once. The reason is saved first, so the cancellation message that
 * Stripe sends back is read as "withdrawn" and not as a failed payment.
 */
export async function cancelListingBilling(listingId: string, reason: "withdrawn"): Promise<{ stopped: boolean }> {
  const billing = await getBilling(listingId);
  const subId = billing?.stripe_subscription_id;
  if (!billing || !subId) return { stopped: false }; // nothing was ever paid for
  const s = stripe();
  let current: Stripe.Subscription | null = null;
  try {
    current = await s.subscriptions.retrieve(subId);
  } catch (e) {
    if (!isMissingResource(e)) throw e;
  }
  if (!current) return { stopped: false };
  if (current.status !== "canceled") {
    const { error } = await db()
      .from("listing_billing")
      .update({ cancel_reason: reason, updated_at: new Date().toISOString() })
      .eq("listing_id", listingId);
    if (error) throw new Error(error.message);
    await s.subscriptions.cancel(subId);
  }
  await syncSubscription(subId);
  return { stopped: true };
}

export function subscriptionIdOf(invoice: Stripe.Invoice): string | null {
  const inv = invoice as unknown as {
    subscription?: string | { id: string } | null;
    parent?: { subscription_details?: { subscription?: string | { id: string } | null } | null } | null;
  };
  const v = inv.parent?.subscription_details?.subscription ?? inv.subscription ?? null;
  if (!v) return null;
  return typeof v === "string" ? v : v.id;
}

/**
 * Reads the subscription fresh from Stripe (so events arriving out of order
 * don't matter) and updates the billing record and listing:
 * - unpaid (retries used up): listing hidden as payment_hold
 * - paid again: listing goes back to where it was
 * - cancelled (not because it sold): listing withdrawn
 */
export async function syncSubscription(subId: string): Promise<void> {
  const sub = await stripe().subscriptions.retrieve(subId, { expand: ["latest_invoice"] });
  const listingId = sub.metadata?.listing_id;
  if (!listingId) return;

  const d = db();
  const billing = await getBilling(listingId);
  if (!billing) return;
  if (billing.stripe_subscription_id && billing.stripe_subscription_id !== sub.id) return; // an old or duplicate subscription

  const { data: listingData } = await d.from("listings").select("id, status").eq("id", listingId).maybeSingle();
  const listing = listingData as { id: string; status: string } | null;

  const end = periodEndOf(sub);
  const invoice = sub.latest_invoice && typeof sub.latest_invoice !== "string" ? sub.latest_invoice : null;
  const update: Record<string, unknown> = {
    status: sub.status,
    current_period_end: end ? new Date(end * 1000).toISOString() : null,
    pay_url: invoice && invoice.status === "open" ? invoice.hosted_invoice_url ?? null : null,
    updated_at: new Date().toISOString(),
  };
  if (!billing.stripe_subscription_id) update.stripe_subscription_id = sub.id;

  let refresh = false;
  if (listing) {
    if (sub.status === "unpaid" && ON_MARKET.includes(listing.status)) {
      update.held_from_status = listing.status;
      const { error } = await d.from("listings").update({ status: "payment_hold" }).eq("id", listingId).eq("status", listing.status);
      if (error) throw new Error(error.message);
      refresh = true;
    } else if (PAID_SUB_STATUSES.has(sub.status) && listing.status === "payment_hold") {
      const back = billing.held_from_status && ON_MARKET.includes(billing.held_from_status) ? billing.held_from_status : "live";
      const { error } = await d.from("listings").update({ status: back }).eq("id", listingId).eq("status", "payment_hold");
      if (error) throw new Error(error.message);
      update.held_from_status = null;
      refresh = true;
    } else if (sub.status === "canceled" && billing.cancel_reason !== "sold" && ["pending_review", "live", "payment_hold"].includes(listing.status)) {
      const { error } = await d.from("listings").update({ status: "withdrawn" }).eq("id", listingId).eq("status", listing.status);
      if (error) throw new Error(error.message);
      update.held_from_status = null;
      if (!billing.cancel_reason) update.cancel_reason = "cancelled";
      refresh = true;
    }
  }

  const { error } = await d.from("listing_billing").update(update).eq("listing_id", listingId);
  if (error) throw new Error(error.message);
  // Remember the monthly fee this seller actually agreed to, so the billing page
  // never shows a newer catalogue price. Failure here must not stop payment handling.
  const monthly = amountFromCents(sub.items?.data?.[0]?.price?.unit_amount);
  if (monthly !== null) {
    const { error: amountError } = await d.from("listing_billing").update({ monthly_amount: monthly }).eq("listing_id", listingId);
    if (amountError) console.warn("[stripe] monthly_amount not saved. Has the billing-amounts database change been applied?", amountError.message);
  }
  if (refresh) await d.rpc("refresh_listings_search");
}

/**
 * Stripe creates each monthly invoice as a draft about an hour before
 * charging. If the home has sold, stop the subscription and remove the draft,
 * so the seller isn't charged again.
 */
export async function handleRenewalInvoice(invoice: Stripe.Invoice): Promise<void> {
  if (invoice.billing_reason !== "subscription_cycle") return;
  const subId = subscriptionIdOf(invoice);
  if (!subId) return;

  const s = stripe();
  const sub = await s.subscriptions.retrieve(subId);
  const listingId = sub.metadata?.listing_id;
  if (!listingId || sub.status === "canceled") return;

  const { data } = await db().from("listings").select("status").eq("id", listingId).maybeSingle();
  const reason = stopReasonFor((data as { status: string } | null)?.status);
    if (!reason) return; // only sold or withdrawn listings stop here

  await db().from("listing_billing").update({ cancel_reason: reason }).eq("listing_id", listingId);
  await s.subscriptions.cancel(subId);
  const invoiceId = invoice.id;
  if (invoiceId) {
    try {
      await s.invoices.del(invoiceId);
    } catch {
      try {
        await s.invoices.voidInvoice(invoiceId);
      } catch {
        console.error(`[stripe] Could not remove invoice ${invoiceId} for sold listing ${listingId}. Check it in Stripe.`);
      }
    }
  }
  await syncSubscription(subId);
}