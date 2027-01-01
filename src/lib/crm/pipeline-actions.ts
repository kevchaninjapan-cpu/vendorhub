"use server";

import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/documents/schema";
import { contactDb } from "./buyer-contacts-server";
import { isContactKind, UUID_RE } from "./activity";
import { isLostReason, isRuleKey, isStage, nzToday, taskProblem } from "./pipeline";

// Actions for CRM D. The database checks the listing and the contact belong to the signed-in seller and
// that the listing is on a Pro or Elite pack. Nothing here contacts a buyer.

const FRIENDLY: Record<string, string> = {
  AUTH_REQUIRED: "Please sign in first.",
  NOT_LISTING_OWNER: "You can only manage contacts on your own listings.",
  NOT_CONTACT_OWNER: "That contact is not on your listing.",
  LEAD_NOT_FOUND: "That buyer is no longer in your pipeline.",
  PRO_FEATURE: "Pipeline stages, follow-up tasks and reminders come with the Pro and Elite packs.",
  INVALID_STAGE: "That stage is not valid.",
  INVALID_REASON: "Choose one of the listed reasons.",
  TASK_INVALID: "Add a short task (up to 200 characters) and a due date.",
  TASK_NOT_FOUND: "That task no longer exists.",
  TOO_MANY_TASKS: "You have a lot of open follow-ups. Finish or delete some first.",
};

function friendly(e: unknown): string {
  const text = (e as { message?: string } | null)?.message ?? "";
  for (const code of Object.keys(FRIENDLY)) if (text.includes(code)) return FRIENDLY[code];
  return "We couldn't save that. Please try again.";
}

async function call(fn: string, params: Record<string, unknown>): Promise<ActionResult<null>> {
  const { db } = await contactDb();
  try {
    const { error } = await db.rpc(fn, params);
    if (error) throw error;
    revalidatePath("/account/pipeline");
    revalidatePath("/account/contacts");
    revalidatePath("/account/actions");
    return { ok: true, data: null };
  } catch (e) {
    console.error("[pipeline]", fn, e);
    return { ok: false, error: friendly(e) };
  }
}

const invalid = (): ActionResult<null> => ({ ok: false, error: "That request was not valid." });

// Email and added contacts. Registered buyers keep using the existing stage controls.
export async function setContactStage(listingId: string, kind: string, contactId: string, stage: string, clear: boolean): Promise<ActionResult<null>> {
  if (!UUID_RE.test(listingId) || !UUID_RE.test(contactId) || (kind !== "external" && kind !== "manual") || (!clear && !isStage(stage))) return invalid();
  return call("vh_set_contact_stage", { p_listing: listingId, p_kind: kind, p_contact: contactId, p_stage: clear ? "enquired" : stage, p_clear: clear });
}

export async function setLostReason(listingId: string, kind: string, contactId: string, reason: string): Promise<ActionResult<null>> {
  if (!UUID_RE.test(listingId) || !UUID_RE.test(contactId) || !isContactKind(kind) || !isLostReason(reason)) return invalid();
  return call("vh_set_lost_reason", { p_listing: listingId, p_kind: kind, p_contact: contactId, p_reason: reason });
}

// Works for all three kinds. Registered buyers' tasks go through the existing task function.
export async function addContactTask(listingId: string, kind: string, contactId: string, title: string, dueOn: string): Promise<ActionResult<null>> {
  if (!UUID_RE.test(listingId) || !UUID_RE.test(contactId) || !isContactKind(kind)) return invalid();
  const problem = taskProblem(title, dueOn, nzToday());
  if (problem) return { ok: false, error: problem };
  return call("vh_add_contact_task", { p_listing: listingId, p_kind: kind, p_contact: contactId, p_title: title.trim(), p_due: dueOn });
}

export async function setContactTaskDone(taskId: string, done: boolean): Promise<ActionResult<null>> {
  if (!UUID_RE.test(taskId)) return invalid();
  return call("vh_set_contact_task_done", { p_task: taskId, p_done: done === true });
}

export async function deleteContactTask(taskId: string): Promise<ActionResult<null>> {
  if (!UUID_RE.test(taskId)) return invalid();
  return call("vh_delete_contact_task", { p_task: taskId });
}

export async function setTaskRule(rule: string, enabled: boolean): Promise<ActionResult<null>> {
  if (!isRuleKey(rule)) return invalid();
  return call("vh_set_task_rule", { p_rule: rule, p_enabled: enabled === true });
}
