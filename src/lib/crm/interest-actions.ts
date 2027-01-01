"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/documents/schema";
import { contactDb } from "./buyer-contacts-server";
import { isContactKind, UUID_RE } from "./activity";
import { isOverrideDays, isOverrideLevel, MAX_REASON } from "./interest";

const FRIENDLY: Record<string, string> = {
  AUTH_REQUIRED: "Please sign in first.",
  NOT_CONTACT_OWNER: "You can only change levels for your own buyers.",
  INVALID_LEVEL: "Choose a level.",
  INVALID_DAYS: "Choose how long the override lasts.",
};

function friendly(e: unknown): string {
  const text = (e as { message?: string } | null)?.message ?? "";
  for (const code of Object.keys(FRIENDLY)) if (text.includes(code)) return FRIENDLY[code];
  return "We couldn't save that. Please try again.";
}

// The seller overrides the automatic level for one of their buyers, or goes back to automatic.
// The database checks that the buyer belongs to the signed-in seller. The score keeps calculating.
export async function setInterestOverride(
  listingId: string,
  kind: string,
  contactId: string,
  level: string,
  reason: string,
  days: number | null,
): Promise<ActionResult<null>> {
  if (!UUID_RE.test(listingId) || !UUID_RE.test(contactId) || !isContactKind(kind) || !isOverrideLevel(level) || !isOverrideDays(days)) {
    return { ok: false, error: "That request wasn't valid." };
  }
  const note = reason.trim();
  if (note.length > MAX_REASON) return { ok: false, error: `Keep the reason under ${MAX_REASON} characters.` };

  const { db } = await contactDb();
  try {
    const { error } = await db.rpc("vh_set_interest_override", {
      p_listing: listingId,
      p_kind: kind,
      p_contact: contactId,
      p_level: level,
      p_reason: note || null,
      p_days: days,
    });
    if (error) throw error;
    revalidatePath("/account/contacts");
    revalidatePath(`/account/contacts/${listingId}/${kind}/${contactId}`);
    return { ok: true, data: null };
  } catch (e) {
    console.error("[interest] override failed:", e);
    return { ok: false, error: friendly(e) };
  }
}
