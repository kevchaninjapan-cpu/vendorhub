import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { describeFilters, filtersKey, sanitizeFilters } from "@/lib/alerts/filters";

export const dynamic = "force-dynamic";

const MAX_ALERTS = 10;
const MAX_BODY_CHARS = 4000;
const LIMIT_MESSAGE = `You can have up to ${MAX_ALERTS} alerts. Delete one in your account first.`;

// Saves the buyer's current search as a daily email alert.
// Only the filters are saved (not the map area), cleaned by sanitizeFilters.
export async function POST(req: Request) {
  const text = await req.text().catch(() => "");
  if (text.length > MAX_BODY_CHARS) return NextResponse.json({ error: "That request was too large." }, { status: 413 });

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return NextResponse.json({ error: "That request wasn't valid." }, { status: 400 });
  }
  const raw = (body as { filters?: unknown } | null)?.filters;
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return NextResponse.json({ error: "Missing search filters." }, { status: 400 });
  }
  const filters = sanitizeFilters(raw);

  const cookieStore = await cookies();
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          /* ignore in route handlers that can't set cookies */
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Sign in to save an alert." }, { status: 401 });

  const { data: existing, error: listError } = await supabase
    .from("saved_searches")
    .select("id, filters, alert_frequency")
    .eq("user_id", user.id);
  if (listError) {
    console.error("[alerts] list failed:", listError.message);
    return NextResponse.json({ error: "We couldn't save your alert. Please try again." }, { status: 500 });
  }
  const rows = (existing ?? []) as { id: string; filters: unknown; alert_frequency: string }[];

  // The same search again: switch it back on if it was paused, otherwise leave it
  const key = filtersKey(filters);
  const same = rows.find((r) => filtersKey(sanitizeFilters(r.filters)) === key);
  if (same) {
    if (same.alert_frequency !== "daily") {
      await supabase
        .from("saved_searches")
        .update({ alert_frequency: "daily", last_run_at: new Date().toISOString() })
        .eq("id", same.id)
        .eq("user_id", user.id);
    }
    return NextResponse.json({ id: same.id, existing: true, name: describeFilters(filters) });
  }

  if (rows.length >= MAX_ALERTS) return NextResponse.json({ error: LIMIT_MESSAGE }, { status: 409 });

  const name = describeFilters(filters).slice(0, 100);
  const { data, error } = await supabase
    .from("saved_searches")
    .insert({ user_id: user.id, name, filters, alert_frequency: "daily" })
    .select("id")
    .single();
  if (error) {
    if (error.message.includes("ALERT_LIMIT")) return NextResponse.json({ error: LIMIT_MESSAGE }, { status: 409 });
    console.error("[alerts] insert failed:", error.message);
    return NextResponse.json({ error: "We couldn't save your alert. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ id: data.id, existing: false, name });
}
