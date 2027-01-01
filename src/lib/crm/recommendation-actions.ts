"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/documents/schema";
import { contactDb } from "./buyer-contacts-server";
import { UUID_RE } from "./activity";
import { KEY_RE, SNOOZE_DAYS, STATE_ACTIONS } from "./recommendations";

const FRIENDLY: Record<string, string> = {
  AUTH_REQUIRED: "Please sign in first.",
  NOT_OWNER: "You can only change recommendations on your own listings.",
  INVALID_DAYS: "Choose how long to snooze it for.",
};

function friendly(e: unknown): string {
  const text = (e as { message?: string } | null)?.message ?? "";
  for (const code of Object.keys(FRIENDLY)) if (text.includes(code)) return FRIENDLY[code];
  return "We couldn't save that. Please try again.";
}

// The seller marks a recommendation done, snoozes it, dismisses it, or puts it back.
// The database checks the listing belongs to the signed-in seller. Nothing is sent to anyone.
export async function setRecommendationState(listingId: string, key: string, fingerprint: string, action: string, days: number | null): Promise<ActionResult<null>> {
  const valid =
    UUID_RE.test(listingId) && KEY_RE.test(key) && typeof fingerprint === "string" && fingerprint.length <= 200 &&
    (STATE_ACTIONS as readonly string[]).includes(action) && (days === null || SNOOZE_DAYS.includes(days));
  if (!valid) return { ok: false, error: "That request wasn't valid." };

  const { db } = await contactDb();
  try {
    const { error } = await db.rpc("vh_set_recommendation_state", { p_listing: listingId, p_key: key, p_fingerprint: fingerprint, p_status: action, p_days: action === "snoozed" ? days : null });
    if (error) throw error;
    revalidatePath("/account/actions");
    return { ok: true, data: null };
  } catch (e) {
    console.error("[recommendations] state failed:", e);
    return { ok: false, error: friendly(e) };
  }
}
