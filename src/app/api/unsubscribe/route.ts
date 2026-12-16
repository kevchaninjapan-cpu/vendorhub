import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { verifyUnsubscribe } from "@/lib/crm/unsubscribe";

export const dynamic = "force-dynamic";

// POST: the form on /unsubscribe, or a mail app's one-click Unsubscribe
// button (RFC 8058). GET only redirects to the page, so link scanners that
// open links can't unsubscribe anyone by accident.

async function read(req: Request) {
  const url = new URL(req.url);
  let l = url.searchParams.get("l") ?? "";
  let b = url.searchParams.get("b") ?? "";
  let t = url.searchParams.get("t") ?? "";
  let fromPage = false;
  const type = req.headers.get("content-type") ?? "";
  if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    if (form) {
      l = l || String(form.get("l") ?? "");
      b = b || String(form.get("b") ?? "");
      t = t || String(form.get("t") ?? "");
      fromPage = form.get("from") === "page";
    }
  }
  return { l, b, t, fromPage };
}

export async function POST(req: Request) {
  const { l, b, t, fromPage } = await read(req);

  let valid = false;
  try {
    valid = verifyUnsubscribe(l, b, t);
  } catch (e) {
    console.error("[unsubscribe] not configured:", e);
  }
  if (!valid) {
    return fromPage
      ? NextResponse.redirect(new URL("/unsubscribe?invalid=1", req.url), 303)
      : NextResponse.json({ error: "Invalid link" }, { status: 400 });
  }

  const { error } = await supabaseAdmin.rpc("crm_record_optout", {
    p_listing_id: l,
    p_buyer_id: b,
    p_source: fromPage ? "link" : "one_click",
  });
  if (error) {
    console.error("[unsubscribe] failed:", error.message);
    return fromPage
      ? NextResponse.redirect(new URL("/unsubscribe?error=1", req.url), 303)
      : NextResponse.json({ error: "Please try again" }, { status: 500 });
  }

  return fromPage
    ? NextResponse.redirect(new URL("/unsubscribe?done=1", req.url), 303)
    : NextResponse.json({ ok: true });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  return NextResponse.redirect(new URL(`/unsubscribe${url.search}`, req.url), 303);
}