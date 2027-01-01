// Guards the wiring, the wording and the privacy of CRM E. Reads source text only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");

describe("CRM E wiring", () => {
  const nav = read("src/components/account/AccountNav.tsx");
  it("the account menu links to marketing performance, under Selling, after Recommended actions", () => {
    expect(nav).toContain('{ label: "Marketing performance", href: "/account/marketing" }');
    expect(nav.indexOf("Recommended actions")).toBeLessThan(nav.indexOf("Marketing performance"));
    expect(nav.indexOf("Marketing performance")).toBeLessThan(nav.indexOf("E-valuation"));
  });
  it("the page shows the performance component and passes the chosen period and listing", () => {
    const page = read("src/app/(authenticated)/account/marketing/page.tsx");
    expect(page).toContain("<MarketingPerformance period={p.period} listing={p.listing} />");
  });
});

describe("CRM E privacy and safety", () => {
  const server = read("src/lib/crm/attribution-server.ts");
  const logic = read("src/lib/crm/attribution.ts");
  const view = read("src/components/crm/MarketingPerformance.tsx");
  const route = read("src/app/(authenticated)/account/marketing/export/route.ts");

  it("reads through the one database function that only returns the signed-in seller's data", () => {
    expect(server).toContain('rpc("vh_attribution_rows")');
    expect(server).not.toMatch(/supabaseAdmin|SERVICE_ROLE/);
  });
  it("the counting is plain code with no database or browser access", () => {
    expect(logic).not.toMatch(/supabase|server-only|next\/|fetch\(/);
  });
  it("the page shows counts only, never a name, email or phone number", () => {
    expect(view).not.toMatch(/display_name|\.email|\.phone|full_name/);
  });
  it("the export is a private download that is never cached", () => {
    expect(route).toContain("no-store");
    expect(route).toContain("attachment");
    expect(route).toContain('"Content-Type": "text/csv; charset=utf-8"');
  });
  it("the export fails closed when the figures could not be read", () => {
    expect(route).toContain("status: 503");
  });
  it("the page explains what a channel is, and does not claim to prove where someone found the home", () => {
    expect(view).toContain("ATTRIBUTION_NOTES");
    expect(logic).toContain("does not prove where they found your home");
  });
  it("makes no claim about the best channel, or about spend", () => {
    for (const code of [logic, view]) expect(code).not.toMatch(/best channel|top channel|cost per|return on|ROI|worth spending/i);
  });
  it("nothing in this pack sends a message or changes data", () => {
    for (const code of [server, view, route]) expect(code).not.toMatch(/sendEmail|resend\.com|insert\(|update\(|delete\(|\.rpc\("vh_(set|add|delete)/);
  });
});
