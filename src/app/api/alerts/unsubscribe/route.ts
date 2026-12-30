import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { verifyAlertUnsubscribe } from "@/lib/alerts/unsubscribe";

export const dynamic = "force-dynamic";

// POST: the form on /unsubscribe/alerts, or a mail app's one-click Unsubscribe
// button (RFC 8058). GET only redirects to the page, so link scanners that open
// links can't pause anyone's alert by accident. Pausing keeps the alert, so the
// buyer can switch it back on from their account.
async function read(req: Request) {
  const url = new URL(req.url);
  let a = url.searchParams.get("a") ?? "";
  let t = url.searchParams.get("t") ?? "";
  let fromPage = false;
  const type = req.headers.get("content-type") ?? "";
  if (type.includes("application/x-www-form-urlencoded") || type.includes("multipart/form-data")) {
    const form = await req.formData().catch(() => null);
    if (form) {
      a = a || String(form.get("a") ?? "");
      t = t || String(form.get("t") ?? "");
      fromPage = form.get("from") === "page";
    }
  }
  return { a, t, fromPage };
}

export async function POST(req: Request) {
  const { a, t, fromPage } = await read(req);
  let valid = false;
  try {
    valid = verifyAlertUnsubscribe(a, t);
  } catch (e) {
    console.error("[alert-unsubscribe] not configured:", e);
  }
  if (!valid) {
    return fromPage
      ? NextResponse.redirect(new URL("/unsubscribe/alerts?invalid=1", req.url), 303)
      : NextResponse.json({ error: "Invalid link" }, { status: 400 });
  }

  const { error } = await supabaseAdmin.from("saved_searches").update({ alert_frequency: "off" }).eq("id", a);
  if (error) {
    console.error("[alert-unsubscribe] failed:", error.message);
    return fromPage
      ? NextResponse.redirect(new URL("/unsubscribe/alerts?error=1", req.url), 303)
      : NextResponse.json({ error: "Please try again" }, { status: 500 });
  }
  return fromPage
    ? NextResponse.redirect(new URL("/unsubscribe/alerts?done=1", req.url), 303)
    : NextResponse.json({ ok: true });
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  return NextResponse.redirect(new URL(`/unsubscribe/alerts${url.search}`, req.url), 303);
}
