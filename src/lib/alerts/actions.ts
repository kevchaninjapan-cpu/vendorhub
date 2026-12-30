"use server";
// Pause, resume and delete a buyer's own alerts. These run as the signed-in
// buyer, so the database's own rule (you can only change your own rows) applies too.

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";

export type AlertResult = { ok: boolean; error?: string };

const UUID = /^[0-9a-f-]{36}$/i;

async function getSupabase() {
  const cookieStore = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (toSet) => {
        try {
          toSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          /* ignore in RSC */
        }
      },
    },
  });
}

export async function setAlertPaused(id: string, paused: boolean): Promise<AlertResult> {
  try {
    if (!UUID.test(id)) return { ok: false, error: "That alert no longer exists." };
    const supabase = await getSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "Please sign in first." };

    // Resuming starts from now, so a long pause doesn't send a flood of old homes
    const update = paused
      ? { alert_frequency: "off" }
      : { alert_frequency: "daily", last_run_at: new Date().toISOString() };
    const { data, error } = await supabase
      .from("saved_searches")
      .update(update)
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id");
    if (error) {
      console.error("[alerts] pause failed:", error.message);
      return { ok: false, error: "We couldn't change that alert. Please try again." };
    }
    if (!data || data.length === 0) return { ok: false, error: "That alert no longer exists." };
    revalidatePath("/account/alerts");
    return { ok: true };
  } catch (e) {
    console.error("[alerts] setAlertPaused", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export async function deleteAlert(id: string): Promise<AlertResult> {
  try {
    if (!UUID.test(id)) return { ok: false, error: "That alert no longer exists." };
    const supabase = await getSupabase();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: "Please sign in first." };

    const { data, error } = await supabase
      .from("saved_searches")
      .delete()
      .eq("id", id)
      .eq("user_id", user.id)
      .select("id");
    if (error) {
      console.error("[alerts] delete failed:", error.message);
      return { ok: false, error: "We couldn't delete that alert. Please try again." };
    }
    if (!data || data.length === 0) return { ok: false, error: "That alert no longer exists." };
    revalidatePath("/account/alerts");
    return { ok: true };
  } catch (e) {
    console.error("[alerts] deleteAlert", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}
