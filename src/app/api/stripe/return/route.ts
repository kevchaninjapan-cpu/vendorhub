// src/app/api/stripe/return/route.ts
//
// Where Stripe sends the seller after paying. Confirms the payment straight
// away (so the seller doesn't wait for the webhook), then shows billing.

import { NextResponse } from "next/server";
import { fulfilCheckout } from "@/lib/stripe/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const sessionId = url.searchParams.get("session_id");
  let paid = false;
  if (sessionId && /^cs_[A-Za-z0-9_]+$/.test(sessionId)) {
    try {
      paid = (await fulfilCheckout(sessionId)).paid;
    } catch (e) {
      console.error("[stripe return]", e);
    }
  }
  return NextResponse.redirect(new URL(`/account/billing?payment=${paid ? "success" : "pending"}`, url.origin));
}