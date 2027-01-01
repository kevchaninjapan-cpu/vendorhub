import { NextResponse, type NextRequest } from "next/server";
import { createClient as supabaseServer } from "@/lib/supabase/server";
import { rateLimitResponse } from "@/lib/security/rate-limit";
import { safeRedirect } from "@/lib/security/safe-redirect";
export async function POST(req: NextRequest) {
  const limited = await rateLimitResponse("auth-forgot");
  if (limited) return limited;
  try {
    const body = await req.json();
    if (typeof body?.email !== "string" || !body.email.trim()) return NextResponse.json({ ok: false }, { status: 400 });
    const next = safeRedirect(typeof body.next === "string" ? body.next : null, "/account", ["/auth", "/signin", "/sign-in", "/api", "/admin"]);
    const site = (process.env.NEXT_PUBLIC_SITE_URL || req.nextUrl.origin).replace(/\/$/, "");
    const supabase = await supabaseServer();
    await supabase.auth.resend({ type: "signup", email: body.email.trim(), options: { emailRedirectTo: `${site}/auth/callback?next=${encodeURIComponent(next)}` } });
  } catch { /* Keep account existence private. */ }
  return NextResponse.json({ ok: true });
}

