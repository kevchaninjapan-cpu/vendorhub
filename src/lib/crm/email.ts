"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email/client";
import { siteUrl } from "@/lib/email/notify";
import CrmFollowUp from "@/lib/email/templates/crm-followup";
import type { ActionResult } from "@/lib/documents/schema";
import {
  EMAIL_TEMPLATES,
  MAX_BODY,
  MAX_SUBJECT,
  PLACEHOLDER,
  type EmailTemplate,
  type LeadEmailStatus,
} from "./email-schema";
import { oneClickUnsubscribeUrl, unsubscribeUrl } from "./unsubscribe";

// Follow-up emails from a seller to a buyer. Every rule (pack, consent,
// opt-out, 3-day gap, placeholders) is checked in the database by
// crm_record_email; these actions pass the request on and send the email.

const ERRORS: Record<string, string> = {
  AUTH_REQUIRED: "Please sign in first.",
  NOT_LISTING_OWNER: "You can only email buyers about your own listings.",
  LEAD_NOT_FOUND: "That buyer is no longer in your pipeline.",
  LISTING_NOT_FOUND: "That listing no longer exists.",
  PRO_FEATURE: "Follow-up emails come with the Pro and Elite packs.",
  OPTED_OUT: "This buyer has asked not to receive emails about this listing.",
  RATE_LIMITED: "You can email each buyer once every 3 days. Use Messages in the meantime.",
  TEMPLATE_INVALID: "That email type isn't valid.",
  EMAIL_INVALID: "Add a subject (up to 120 characters) and a message (up to 1,800 characters).",
  PLACEHOLDER: "Replace the [square brackets] in your email before sending.",
};

const UUID = /^[0-9a-f-]{36}$/i;
const toSlug = (s: string) => s.toLowerCase().trim().replace(/\s+/g, "-");

function mapError(message: string): string {
  const code = Object.keys(ERRORS).find((k) => message.includes(k));
  return code ? ERRORS[code] : "Something went wrong. Please try again.";
}

async function db() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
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
    }
  );
}

async function buyerEmail(buyerId: string): Promise<string | null> {
  const { data } = await supabaseAdmin.from("profiles").select("email").eq("id", buyerId).maybeSingle();
  const email = (data as { email: string | null } | null)?.email ?? null;
  if (email) return email;
  const { data: u } = await supabaseAdmin.auth.admin.getUserById(buyerId);
  return u?.user?.email ?? null;
}

// Title and link for the email. Never uses the street address, in case the
// seller has hidden it.
async function listingForEmail(listingId: string): Promise<{ title: string; url: string } | null> {
  const { data } = await supabaseAdmin
    .from("listings")
    .select("headline, slug, region, suburb, status")
    .eq("id", listingId)
    .maybeSingle();
  const l = data as {
    headline: string | null;
    slug: string | null;
    region: string | null;
    suburb: string | null;
    status: string;
  } | null;
  if (!l) return null;
  const title = l.headline ?? (l.suburb ? `the home in ${l.suburb}` : "the home you enquired about");
  const live = l.status === "live" || l.status === "under_offer";
  const path =
    live && l.slug && l.region && l.suburb ? `/listings/${toSlug(l.region)}/${toSlug(l.suburb)}/${l.slug}` : "/buy";
  return { title, url: siteUrl() + path };
}

export async function getLeadEmailStatus(listingId: string, buyerId: string): Promise<ActionResult<LeadEmailStatus>> {
  try {
    if (!UUID.test(listingId) || !UUID.test(buyerId)) return { ok: false, error: ERRORS.LEAD_NOT_FOUND };
    const supabase = await db();
    const { data, error } = await supabase.rpc("crm_email_status", { p_listing_id: listingId, p_buyer_id: buyerId });
    if (error) return { ok: false, error: mapError(error.message) };
    return { ok: true, data: data as LeadEmailStatus };
  } catch (e) {
    console.error("[crm-email] status failed:", e);
    return { ok: false, error: "Couldn't check email settings." };
  }
}

export async function sendLeadEmail(
  listingId: string,
  buyerId: string,
  template: EmailTemplate,
  subject: string,
  body: string
): Promise<ActionResult<{ emailed: boolean }>> {
  try {
    if (!UUID.test(listingId) || !UUID.test(buyerId)) return { ok: false, error: ERRORS.LEAD_NOT_FOUND };
    if (!(EMAIL_TEMPLATES as readonly string[]).includes(template)) return { ok: false, error: ERRORS.TEMPLATE_INVALID };
    const s = (subject ?? "").trim();
    const b = (body ?? "").trim();
    if (!s || s.length > MAX_SUBJECT || !b || b.length > MAX_BODY) return { ok: false, error: ERRORS.EMAIL_INVALID };
    if (PLACEHOLDER.test(s) || PLACEHOLDER.test(b)) return { ok: false, error: ERRORS.PLACEHOLDER };

    // Build the unsubscribe links first, so a missing secret stops the send
    // before anything is recorded.
    let pageUrl: string;
    let oneClick: string;
    try {
      pageUrl = unsubscribeUrl(listingId, buyerId);
      oneClick = oneClickUnsubscribeUrl(listingId, buyerId);
    } catch {
      return { ok: false, error: "Follow-up emails aren't set up yet (UNSUBSCRIBE_SECRET is missing)." };
    }

    const supabase = await db();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return { ok: false, error: ERRORS.AUTH_REQUIRED };

    const { data, error } = await supabase.rpc("crm_record_email", {
      p_listing_id: listingId,
      p_buyer_id: buyerId,
      p_template: template,
      p_subject: s,
      p_body: b,
    });
    if (error) return { ok: false, error: mapError(error.message) };
    const rec = data as { email_id: string; conversation_id: string };

    let emailed = false;
    const [to, listing] = await Promise.all([buyerEmail(buyerId), listingForEmail(listingId)]);
    if (to && listing) {
      const res = (await sendEmail({
        to,
        subject: s,
        react: CrmFollowUp({
          listingTitle: listing.title,
          body: b,
          replyUrl: `${siteUrl()}/account/messages/${rec.conversation_id}`,
          listingUrl: listing.url,
          unsubscribeUrl: pageUrl,
        }),
        headers: {
          "List-Unsubscribe": `<${oneClick}>`,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
      })) as { ok?: boolean };
      emailed = res.ok === true;
    }

    revalidatePath("/account/pipeline");
    return { ok: true, data: { emailed } };
  } catch (e) {
    console.error("[crm-email] send failed:", e);
    return { ok: false, error: "Something went wrong. Please try again." };
  }
}

export async function setMyEmailOptOut(listingId: string, optOut: boolean): Promise<ActionResult<null>> {
  try {
    if (!UUID.test(listingId)) return { ok: false, error: ERRORS.LISTING_NOT_FOUND };
    const supabase = await db();
    const { error } = await supabase.rpc("crm_set_my_optout", { p_listing_id: listingId, p_opt_out: optOut });
    if (error) return { ok: false, error: mapError(error.message) };
    return { ok: true, data: null };
  } catch (e) {
    console.error("[crm-email] opt-out failed:", e);
    return { ok: false, error: "Couldn't save your setting. Please try again." };
  }
}