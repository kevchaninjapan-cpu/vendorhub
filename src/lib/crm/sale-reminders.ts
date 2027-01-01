import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { emailUser } from "@/lib/email/notify";
import { formatDateOnly } from "@/lib/viewings/request-schema";
import { dueText } from "./sale-progress";

// Emails the SELLER a reminder about their own sale dates. Never a buyer. Called from the daily reminder route.
// It never throws, so a problem here cannot stop the follow-up reminders that run before it.

type Due = { seller_id: string; offer_id: string; listing_title: string; item_key: string; label: string; due_on: string; days: number; stage: number };

export type SaleReminderResult = { due: number; sellers: number; emails_sent: number; skipped?: string };

export async function sendSaleReminders(dry: boolean): Promise<SaleReminderResult> {
  const none: SaleReminderResult = { due: 0, sellers: 0, emails_sent: 0 };
  try {
    const { data, error } = await supabaseAdmin.rpc("vh_sale_reminders_due");
    if (error) {
      // Most likely the CRM F database script has not been applied yet.
      console.warn("[sale-reminders] not ready:", error.message);
      return { ...none, skipped: "database script not applied" };
    }
    const rows = ((data ?? []) as Due[]).filter((r) => r && r.seller_id && r.offer_id && r.item_key);
    const bySeller = new Map<string, Due[]>();
    for (const r of rows) bySeller.set(r.seller_id, [...(bySeller.get(r.seller_id) ?? []), r]);
    if (dry) return { due: rows.length, sellers: bySeller.size, emails_sent: 0 };
    // Without an email service nothing can be sent, so leave every reminder to be sent once it is switched on.
    if (!process.env.RESEND_API_KEY) return { due: rows.length, sellers: bySeller.size, emails_sent: 0, skipped: "email is not switched on" };

    let sent = 0;
    for (const [sellerId, items] of bySeller) {
      try {
        const lines = items.slice(0, 10).map((r) => `${r.label} - ${r.listing_title}: ${dueText(r.days)} (${formatDateOnly(r.due_on)})`);
        if (items.length > 10) lines.push(`...and ${items.length - 10} more.`);
        await emailUser({
          userId: sellerId,
          subject: items.length === 1 ? "1 date to check on your sale" : `${items.length} dates to check on your sale`,
          heading: "Your sale reminders",
          lines: ["These dates you recorded are coming up or have passed. Check them with your lawyer:", ...lines],
          buttonLabel: "Open your sale progress",
          path: "/account/sales",
          label: "sale.reminder",
        });
        const { error: markErr } = await supabaseAdmin.rpc("vh_sale_mark_reminded", {
          p_items: items.map((r) => ({ offer_id: r.offer_id, item_key: r.item_key, stage: r.stage })),
        });
        if (markErr) console.error("[sale-reminders] mark failed:", markErr.message);
        else sent++;
      } catch (e) {
        console.error("[sale-reminders] seller failed:", e);
      }
    }
    return { due: rows.length, sellers: bySeller.size, emails_sent: sent };
  } catch (e) {
    console.error("[sale-reminders] failed:", e);
    return { ...none, skipped: "error" };
  }
}
