// Guards the wiring, wording and safety of CRM F. Reads source text only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");

describe("CRM F wiring", () => {
  const nav = read("src/components/account/AccountNav.tsx");
  const cron = read("src/app/api/cron/crm-reminders/route.ts");
  const board = read("src/components/offers/NegotiationsBoard.tsx");
  const actions = read("src/components/crm/RecommendedActions.tsx");

  it("the menu links to sale progress, under Selling, after Marketing performance", () => {
    expect(nav).toContain('{ label: "Sale progress", href: "/account/sales" }');
    expect(nav.indexOf("Marketing performance")).toBeLessThan(nav.indexOf("Sale progress"));
    expect(nav.indexOf("Sale progress")).toBeLessThan(nav.indexOf("E-valuation"));
  });
  it("the daily reminder route also sends sale reminders, after the follow-up reminders, and keeps its own checks", () => {
    expect(cron).toContain('import { sendSaleReminders } from "@/lib/crm/sale-reminders";');
    expect(cron.indexOf("for (const [sellerId, tasks] of bySeller)")).toBeLessThan(cron.indexOf("await sendSaleReminders(dry)"));
    expect(cron.indexOf("const sale = await sendSaleReminders(dry);")).toBeLessThan(cron.indexOf("sale_reminders: sale"));
    expect(cron).toContain("if (!authorised(req))");
    expect(cron).toContain('supabaseAdmin.rpc("vh_due_reminders_all")');
  });
  it("an accepted offer links sellers to the sale page, and not buyers", () => {
    expect(board).toContain('{role === "seller" ? (');
    expect(board).toContain('href="/account/sales"');
    expect(board).toContain("Track this sale");
  });
  it("Recommended actions shows the sale dates above its own note", () => {
    expect(actions).toContain('import SaleMilestonesNotice from "./SaleMilestonesNotice";');
    expect(actions.indexOf("<SaleMilestonesNotice />")).toBeLessThan(actions.indexOf("{RECOMMENDATION_NOTE}"));
    expect(actions).toContain("Why am I seeing this?");
  });
});

describe("CRM F safety", () => {
  const files = {
    actions: read("src/lib/crm/sale-progress-actions.ts"),
    server: read("src/lib/crm/sale-progress-server.ts"),
    logic: read("src/lib/crm/sale-progress.ts"),
    manager: read("src/components/crm/SaleManager.tsx"),
    notice: read("src/components/crm/SaleMilestonesNotice.tsx"),
    list: read("src/app/(authenticated)/account/sales/page.tsx"),
    detail: read("src/app/(authenticated)/account/sales/[offer]/page.tsx"),
  };
  const reminders = read("src/lib/crm/sale-reminders.ts");

  it("nothing here can send an email or a message to a buyer", () => {
    for (const [name, code] of Object.entries(files)) {
      expect(code, name).not.toMatch(/sendEmail|emailUser|resend\.com|api\.resend|send_listing_message|start_listing_enquiry|fetch\(/);
    }
  });
  it("reminders go to the seller only, and only when email is switched on", () => {
    expect(reminders).toContain("userId: sellerId");
    expect(reminders).not.toMatch(/buyer_id|buyer\.email|buyer_name/);
    expect(reminders).toContain("RESEND_API_KEY");
    expect(reminders).toContain("catch (e)");
  });
  it("a reminder is marked sent only after its email went out", () => {
    expect(reminders.indexOf("await emailUser(")).toBeLessThan(reminders.indexOf('rpc("vh_sale_mark_reminded"'));
  });
  it("nothing here can mark a sale unconditional, end a sale or change an offer", () => {
    for (const [name, code] of Object.entries(files)) {
      expect(code, name).not.toMatch(/confirm_unconditional|sale_fell_through|accept_offer|counter_offer|decline_offer|submit_offer|admin_undo/);
    }
  });
  it("every change goes through a database function that checks ownership", () => {
    for (const fn of ["vh_sale_start", "vh_sale_add_condition", "vh_sale_update_condition", "vh_sale_delete_condition", "vh_sale_set_date", "vh_sale_mark"]) expect(files.actions).toContain(fn);
    expect(files.server).toContain('rpc("vh_my_sales")');
    expect(files.server).toContain('rpc("vh_sale_detail"');
  });
  it("the actions never take a seller id from the browser", () => {
    expect(files.actions).not.toContain("p_seller");
    expect(files.actions).not.toContain("seller_id");
  });
  it("server actions only export async functions, as Next.js requires", () => {
    expect(/^export (?!async function)/m.test(files.actions)).toBe(false);
  });
  it("the logic is plain code with no database or browser access", () => {
    expect(files.logic).not.toMatch(/supabase|server-only|next\/|fetch\(/);
  });
  it("settlement cannot be recorded until the sale is marked unconditional", () => {
    expect(files.manager).toContain("markDisabled={!unconditional && !settled}");
    expect(files.actions).toContain("NOT_UNCONDITIONAL");
  });
  it("the seller is told VendorHub never marks a sale unconditional, and is pointed to their lawyer", () => {
    expect(files.manager).toContain("VendorHub never does this for you");
    expect(files.manager).toContain("Your lawyer confirms when the agreement is unconditional");
    expect(files.manager).toContain("SALE_DISCLAIMER");
    expect(files.list).toContain("SALE_DISCLAIMER");
  });
  it("a sale that is not yours looks the same as one that does not exist", () => {
    expect(files.detail).toContain("notFound()");
    expect(files.server).toContain("SALE_NOT_FOUND");
  });
  it("the notice is quiet when there is nothing to say, shows only urgent and high items, and never breaks the page", () => {
    expect(files.notice).toContain('x.item.severity !== "medium"');
    expect(files.notice).toContain("NEXT_REDIRECT");
    expect(files.notice).toContain("return null");
  });
  it("Starter sellers are told the dates come with Pro and Elite", () => {
    expect(files.manager).toContain("comes with the Pro and Elite packs");
  });
});
