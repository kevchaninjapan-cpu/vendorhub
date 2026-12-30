// src/app/api/stripe/webhook/route.ts
//
// Stripe tells VendorHub about payments here. Every message is checked
// against STRIPE_WEBHOOK_SECRET, so nobody can fake a payment.

import { NextResponse } from "next/server";
import type Stripe from "stripe";
import {
  db,
  fulfilCheckout,
  handleRenewalInvoice,
  stripe,
  subscriptionIdOf,
  syncSubscription,
} from "@/lib/stripe/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) {
    return NextResponse.json({ error: "Webhook not configured" }, { status: 400 });
  }

  const body = await req.text();
  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(body, signature, secret);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  // Each event is handled once. Stripe re-sends if we fail.
  const d = db();
  const { error: seenError } = await d.from("stripe_events").insert({ id: event.id, type: event.type });
  if (seenError) {
    if (seenError.code === "23505") return NextResponse.json({ received: true, duplicate: true });
    console.error("[stripe webhook] could not record event", seenError.message);
    return NextResponse.json({ error: "Database error" }, { status: 500 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded": {
        const session = event.data.object as unknown as Stripe.Checkout.Session;
        await fulfilCheckout(session.id);
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const sub = event.data.object as unknown as Stripe.Subscription;
        await syncSubscription(sub.id);
        break;
      }
      case "invoice.created": {
        await handleRenewalInvoice(event.data.object as unknown as Stripe.Invoice);
        break;
      }
      case "invoice.paid":
      case "invoice.payment_failed": {
        const subId = subscriptionIdOf(event.data.object as unknown as Stripe.Invoice);
        if (subId) await syncSubscription(subId);
        break;
      }
      default:
        break;
    }
  } catch (e) {
    // Forget the event so Stripe's retry is processed.
    await d.from("stripe_events").delete().eq("id", event.id);
    console.error("[stripe webhook]", event.type, e);
    return NextResponse.json({ error: "Handler failed" }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}