// src/app/api/stripe/portal/route.ts
//
// Opens Stripe's billing page, where sellers update their card, download
// invoices or cancel a monthly fee.

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { customerIdFor, stripe } from "@/lib/stripe/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const origin = new URL(req.url).origin;
  const cookieStore = await cookies();
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (toSet) => {
          try {
            toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch { /* ignore */ }
        },
      },
    },
  );
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.redirect(`${origin}/signin`, 303);

  const customer = await customerIdFor(user.id);
  if (!customer) return NextResponse.redirect(`${origin}/account/billing?portal=none`, 303);

  try {
    const session = await stripe().billingPortal.sessions.create({
      customer,
      return_url: `${origin}/account/billing`,
    });
    return NextResponse.redirect(session.url, 303);
  } catch (e) {
    console.error("[stripe portal]", e);
    return NextResponse.redirect(`${origin}/account/billing?portal=error`, 303);
  }
}