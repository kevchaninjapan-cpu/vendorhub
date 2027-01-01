"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/documents/schema";
import { contactDb } from "./buyer-contacts-server";
import { UUID_PATTERN, conditionProblem, dateProblem, isConditionStatus, isDateField, isMarkField, nzToday } from "./sale-progress";

// Actions for sale progress. The database checks the offer is an accepted one on the signed-in seller's own
// Pro or Elite listing. Nothing here contacts a buyer, and nothing here can mark a sale unconditional.

const FRIENDLY: Record<string, string> = {
  AUTH_REQUIRED: "Please sign in first.",
  SALE_NOT_FOUND: "That sale is not on your listings, or the offer is no longer accepted.",
  CONDITION_NOT_FOUND: "That condition no longer exists.",
  PRO_FEATURE: "Sale progress comes with the Pro and Elite packs.",
  NOT_TRACKING: "Start tracking this sale first.",
  INVALID_KIND: "Choose a type of condition.",
  INVALID_LABEL: "Describe the condition in up to 100 characters.",
  INVALID_STATUS: "Choose a status.",
  INVALID_DATE: "Choose a date within the last year or the next two years.",
  INVALID_FIELD: "That request was not valid.",
  TOO_MANY: "You have reached the limit of 30 conditions for this sale.",
  NOT_UNCONDITIONAL: "Mark the sale unconditional on My listings first. Your lawyer confirms when that is.",
};

function friendly(e: unknown): string {
  const text = (e as { message?: string } | null)?.message ?? "";
  for (const code of Object.keys(FRIENDLY)) if (text.includes(code)) return FRIENDLY[code];
  return "We couldn't save that. Please try again.";
}

async function call(offerId: string | null, fn: string, params: Record<string, unknown>): Promise<ActionResult<null>> {
  const { db } = await contactDb();
  try {
    const { error } = await db.rpc(fn, params);
    if (error) throw error;
    revalidatePath("/account/sales");
    if (offerId) revalidatePath(`/account/sales/${offerId}`);
    revalidatePath("/account/actions");
    return { ok: true, data: null };
  } catch (e) {
    console.error("[sales]", fn, e);
    return { ok: false, error: friendly(e) };
  }
}

const invalid = (): ActionResult<null> => ({ ok: false, error: "That request was not valid." });

export async function startTracking(offerId: string): Promise<ActionResult<null>> {
  if (!UUID_PATTERN.test(offerId)) return invalid();
  return call(offerId, "vh_sale_start", { p_offer: offerId });
}

export async function addSaleCondition(offerId: string, kind: string, label: string, due: string): Promise<ActionResult<null>> {
  if (!UUID_PATTERN.test(offerId)) return invalid();
  const problem = conditionProblem(kind, label, due, nzToday());
  if (problem) return { ok: false, error: problem };
  return call(offerId, "vh_sale_add_condition", { p_offer: offerId, p_kind: kind, p_label: label.trim(), p_due: due === "" ? null : due });
}

export async function updateSaleCondition(offerId: string, conditionId: string, status: string | null, due: string | null, clearDue: boolean): Promise<ActionResult<null>> {
  if (!UUID_PATTERN.test(offerId) || !UUID_PATTERN.test(conditionId)) return invalid();
  if (status !== null && !isConditionStatus(status)) return invalid();
  if (due !== null) {
    const problem = dateProblem(due, nzToday());
    if (problem || due === "") return { ok: false, error: problem ?? "Choose a date." };
  }
  return call(offerId, "vh_sale_update_condition", { p_condition: conditionId, p_status: status, p_due: due, p_clear_due: clearDue === true });
}

export async function deleteSaleCondition(offerId: string, conditionId: string): Promise<ActionResult<null>> {
  if (!UUID_PATTERN.test(offerId) || !UUID_PATTERN.test(conditionId)) return invalid();
  return call(offerId, "vh_sale_delete_condition", { p_condition: conditionId });
}

export async function setSaleDate(offerId: string, field: string, date: string): Promise<ActionResult<null>> {
  if (!UUID_PATTERN.test(offerId) || !isDateField(field)) return invalid();
  const problem = dateProblem(date, nzToday());
  if (problem) return { ok: false, error: problem };
  return call(offerId, "vh_sale_set_date", { p_offer: offerId, p_field: field, p_date: date === "" ? null : date });
}

export async function markSale(offerId: string, field: string, done: boolean): Promise<ActionResult<null>> {
  if (!UUID_PATTERN.test(offerId) || !isMarkField(field)) return invalid();
  return call(offerId, "vh_sale_mark", { p_offer: offerId, p_field: field, p_done: done === true });
}
