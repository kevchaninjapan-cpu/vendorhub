import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/client";
import { siteUrl } from "@/lib/email/notify";
import SearchAlert from "@/lib/email/templates/search-alert";
import { filtersToBuyHref, sanitizeFilters } from "@/lib/alerts/filters";
import { findNewMatches } from "@/lib/alerts/matches";
import { alertOneClickUrl, alertUnsubscribeUrl } from "@/lib/alerts/unsubscribe";

// Daily: emails each buyer whose saved search has new homes since the alert
// last ran. At most one email per alert a day, and none when nothing is new.
// Called by Vercel Cron with "Authorization: Bearer <CRON_SECRET>".
// Add ?dry=1 to see what would be sent without sending or changing anything.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const BATCH = 100; // alerts per run, oldest first
const MIN_GAP_MS = 20 * 60 * 60 * 1000; // never twice in 20 hours
const MAX_HOMES = 5;

function authorised(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

type AlertRow = {
  id: string;
  user_id: string;
  name: string;
  filters: unknown;
  created_at: string;
  last_run_at: string | null;
};

async function userEmail(userId: string): Promise<string | null> {
  const { data } = await supabaseAdmin.from("profiles").select("email").eq("id", userId).maybeSingle();
  const email = (data as { email: string | null } | null)?.email ?? null;
  if (email) return email;
  const { data: u } = await supabaseAdmin.auth.admin.getUserById(userId);
  return u?.user?.email ?? null;
}

export async function GET(req: Request) {
  if (!authorised(req)) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const dry = new URL(req.url).searchParams.get("dry") === "1";

  // Make sure unsubscribe links can be built before anything is sent
  try {
    alertUnsubscribeUrl("00000000-0000-4000-8000-000000000000");
  } catch {
    return NextResponse.json({ error: "UNSUBSCRIBE_SECRET (or CRON_SECRET) is not set" }, { status: 500 });
  }

  const runStart = new Date();
  const runIso = runStart.toISOString();
  const gate = new Date(runStart.getTime() - MIN_GAP_MS).toISOString();

  const { data, error } = await supabaseAdmin
    .from("saved_searches")
    .select("id, user_id, name, filters, created_at, last_run_at")
    .eq("alert_frequency", "daily")
    .or(`last_run_at.is.null,last_run_at.lt.${gate}`)
    .order("last_run_at", { ascending: true, nullsFirst: true })
    .limit(BATCH);
  if (error) {
    console.error("[search-alerts] lookup failed:", error.message);
    return NextResponse.json({ error: "Lookup failed" }, { status: 500 });
  }
  const alerts = (data ?? []) as AlertRow[];

  const mark = (id: string) =>
    supabaseAdmin.from("saved_searches").update({ last_run_at: runIso }).eq("id", id);

  let withMatches = 0;
  let noMatches = 0;
  let sent = 0;
  let failed = 0;
  let noEmail = 0;
  const base = siteUrl();

  for (const a of alerts) {
    const since = a.last_run_at ?? a.created_at;
    let found: Awaited<ReturnType<typeof findNewMatches>>;
    try {
      found = await findNewMatches(a.filters, since, runIso, MAX_HOMES);
    } catch (e) {
      console.error("[search-alerts] match failed:", a.id, e);
      failed++;
      continue;
    }

    if (found.total === 0) {
      noMatches++;
      if (!dry) await mark(a.id);
      continue;
    }
    withMatches++;
    if (dry) continue;

    const to = await userEmail(a.user_id);
    if (!to) {
      noEmail++;
      continue;
    }

    const pageUrl = alertUnsubscribeUrl(a.id);
    const oneClick = alertOneClickUrl(a.id);
    const res = (await sendEmail({
      to,
      subject: found.total === 1 ? "1 new home matches your alert" : `${found.total} new homes match your alert`,
      react: SearchAlert({
        alertName: a.name,
        homes: found.homes,
        total: found.total,
        siteUrl: base,
        seeAllUrl: base + filtersToBuyHref(sanitizeFilters(a.filters)),
        manageUrl: `${base}/account/alerts`,
        unsubscribeUrl: pageUrl,
      }),
      headers: {
        "List-Unsubscribe": `<${oneClick}>`,
        "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
      },
    })) as { ok?: boolean };

    // Only move the alert on once the email went out, so a failed send is tried again
    if (res.ok === true) {
      sent++;
      await mark(a.id);
    } else {
      failed++;
    }
  }

  return NextResponse.json({
    dry,
    alerts_checked: alerts.length,
    with_new_homes: withMatches,
    no_new_homes: noMatches,
    emails_sent: sent,
    emails_failed: failed,
    skipped_no_email: noEmail,
  });
}
