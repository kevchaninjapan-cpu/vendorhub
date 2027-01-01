"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { ActionResult } from "./schema";
import { OWNERSHIP_TYPES, kindById } from "./register";

// Server actions for the property information pack. Every change goes through the
// signed-in seller's own session, so database ownership rules apply. Privacy
// reviews and buyer access are written by database functions that check ownership.

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const FRIENDLY: Record<string, string> = {
  AUTH_REQUIRED: "Please sign in first.",
  NOT_OWNER: "You can only manage documents on your own listings.",
  DECLARATION_REQUIRED: "Please confirm all three statements and answer the address question.",
  NOT_LEAD: "Choose a buyer who has contacted you about this property.",
  INVALID: "Some details are missing or invalid.",
};

class PackError extends Error {}

async function getSupabase() {
  const jar = await cookies();
  return createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: { getAll: () => jar.getAll(), setAll: () => {} },
  });
}

async function requireUser() {
  const supabase = await getSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new PackError(FRIENDLY.AUTH_REQUIRED);
  return { supabase, user };
}

function message(e: unknown): string {
  if (e instanceof PackError) return e.message;
  const text = e instanceof Error ? e.message : "";
  for (const code of Object.keys(FRIENDLY)) if (text.includes(code)) return FRIENDLY[code];
  return "We couldn't save that. Please try again.";
}

async function run<T>(listingId: string, fn: () => Promise<T>): Promise<ActionResult<T>> {
  try {
    if (!UUID.test(listingId)) throw new PackError(FRIENDLY.INVALID);
    const data = await fn();
    revalidatePath(`/account/listings/${listingId}/information-pack`);
    revalidatePath(`/account/listings/${listingId}/documents`);
    return { ok: true, data };
  } catch (e) {
    console.error("[information-pack]", e);
    return { ok: false, error: message(e) };
  }
}

export async function setOwnershipType(listingId: string, value: string): Promise<ActionResult<null>> {
  return run(listingId, async () => {
    if (!(OWNERSHIP_TYPES as readonly string[]).includes(value)) throw new PackError(FRIENDLY.INVALID);
    const { supabase, user } = await requireUser();
    const { data, error } = await supabase
      .from("listings")
      .update({ ownership_type: value })
      .eq("id", listingId)
      .eq("member_id", user.id)
      .select("id");
    if (error) throw error;
    if (!data || data.length !== 1) throw new PackError(FRIENDLY.NOT_OWNER);
    return null;
  });
}

// Saves what kind of document an upload is, and when it was issued.
export async function classifyDocument(
  listingId: string,
  documentId: string,
  kindId: string,
  issuedOn: string | null,
): Promise<ActionResult<null>> {
  return run(listingId, async () => {
    const kind = kindById(kindId);
    if (!kind || !UUID.test(documentId)) throw new PackError(FRIENDLY.INVALID);
    if (issuedOn && !/^\d{4}-\d{2}-\d{2}$/.test(issuedOn)) throw new PackError("Enter the issue date as a full date.");
    const { supabase } = await requireUser();
    const { data: doc, error: readError } = await supabase
      .from("listing_documents")
      .select("id, doc_type")
      .eq("id", documentId)
      .eq("listing_id", listingId)
      .maybeSingle<{ id: string; doc_type: string }>();
    if (readError) throw readError;
    if (!doc) throw new PackError(FRIENDLY.NOT_OWNER);
    if (doc.doc_type !== kind.docType) throw new PackError("That document was uploaded as a different type.");
    const { error } = await supabase
      .from("listing_documents")
      .update({ doc_kind: kind.id, issued_on: issuedOn || null })
      .eq("id", documentId);
    if (error) throw error;
    return null;
  });
}

export type ReviewInput = {
  permissionToShare: boolean;
  personalInformationReviewed: boolean;
  addressDisclosureAccurate: boolean;
  revealsAddress: boolean | null;
  requireApproval: boolean;
};

export async function reviewDocument(listingId: string, documentId: string, input: ReviewInput): Promise<ActionResult<null>> {
  return run(listingId, async () => {
    if (!UUID.test(documentId)) throw new PackError(FRIENDLY.INVALID);
    const { supabase } = await requireUser();
    const { error } = await supabase.rpc("vh_review_document", {
      p_document: documentId,
      p_reveals_address: input.revealsAddress,
      p_require_approval: !!input.requireApproval,
      p_declarations: {
        permission_to_share: !!input.permissionToShare,
        personal_information_reviewed: !!input.personalInformationReviewed,
        address_disclosure_accurate: !!input.addressDisclosureAccurate,
      },
    });
    if (error) throw error;
    return null;
  });
}

export async function withdrawDocumentReview(listingId: string, documentId: string): Promise<ActionResult<null>> {
  return run(listingId, async () => {
    if (!UUID.test(documentId)) throw new PackError(FRIENDLY.INVALID);
    const { supabase } = await requireUser();
    const { error } = await supabase.rpc("vh_withdraw_document_review", { p_document: documentId });
    if (error) throw error;
    return null;
  });
}

export async function setDocumentAccess(listingId: string, documentId: string, buyerId: string, allow: boolean): Promise<ActionResult<null>> {
  return run(listingId, async () => {
    if (!UUID.test(documentId) || !UUID.test(buyerId)) throw new PackError(FRIENDLY.INVALID);
    const { supabase } = await requireUser();
    const { error } = await supabase.rpc("vh_set_document_grant", { p_document: documentId, p_buyer: buyerId, p_allow: !!allow });
    if (error) throw error;
    return null;
  });
}
