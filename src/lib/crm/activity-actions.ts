"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { ActionResult } from "@/lib/documents/schema";
import { contactDb } from "./buyer-contacts-server";
import { attendanceToDb, isAttendanceValue, isContactKind, UUID_RE } from "./activity";

const FRIENDLY: Record<string, string> = {
  AUTH_REQUIRED: "Please sign in first.",
  NOT_OWNER: "You can only manage viewings on your own listings.",
  VIEWING_NOT_BOOKED: "Only booked viewings can be marked.",
  VIEWING_NOT_STARTED: "You can record attendance once the viewing has started.",
};

function friendly(e: unknown): string {
  const text = (e as { message?: string } | null)?.message ?? "";
  for (const code of Object.keys(FRIENDLY)) if (text.includes(code)) return FRIENDLY[code];
  return "We couldn't save that. Please try again.";
}

// The seller records whether a booked buyer attended. The database checks the listing
// is theirs, the viewing is booked and has started. Nothing is sent to the buyer.
export async function markViewingAttendance(listingId: string, viewingId: string, value: string): Promise<ActionResult<null>> {
  if (!UUID_RE.test(listingId) || !UUID_RE.test(viewingId) || !isAttendanceValue(value)) {
    return { ok: false, error: "That request wasn't valid." };
  }
  const { db } = await contactDb();
  try {
    const { error } = await db.rpc("vh_mark_viewing_attendance", { p_viewing: viewingId, p_attended: attendanceToDb(value) });
    if (error) throw error;
    revalidatePath(`/account/listings/${listingId}/viewings`);
    revalidatePath("/account/contacts");
    return { ok: true, data: null };
  } catch (e) {
    console.error("[activity] attendance failed:", e);
    return { ok: false, error: friendly(e) };
  }
}

// The seller answers a duplicate suggestion: same person, different people, or clear the answer.
export async function setContactLink(formData: FormData): Promise<void> {
  const text = (k: string) => {
    const v = formData.get(k);
    return typeof v === "string" ? v : "";
  };
  const listing = text("listing");
  const aKind = text("a_kind");
  const aId = text("a_id");
  const bKind = text("b_kind");
  const bId = text("b_id");
  const status = text("status");
  const valid =
    UUID_RE.test(listing) &&
    UUID_RE.test(aId) &&
    UUID_RE.test(bId) &&
    isContactKind(aKind) &&
    isContactKind(bKind) &&
    ["same", "different", "clear"].includes(status);
  if (!valid) redirect("/account/contacts?error=1");

  const { db } = await contactDb();
  const { error } = await db.rpc("vh_set_contact_link", {
    p_listing: listing,
    p_a_kind: aKind,
    p_a_id: aId,
    p_b_kind: bKind,
    p_b_id: bId,
    p_status: status,
  });
  if (error) {
    console.error("[activity] link failed:", error.message);
    redirect("/account/contacts?error=1");
  }
  revalidatePath("/account/contacts");
  redirect("/account/contacts?saved=1");
}
