// Guards the wiring, wording and safety of CRM C4C. Reads source text only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");

describe("account menu", () => {
  const nav = read("src/components/account/AccountNav.tsx");
  const shell = read("src/components/account/AccountShell.tsx");

  it("has links to buyer contacts and recommended actions, under Selling", () => {
    expect(nav).toContain('{ label: "Buyer contacts", href: "/account/contacts" }');
    expect(nav).toContain('{ label: "Recommended actions", href: "/account/actions" }');
    expect(nav.indexOf("Buyer pipeline")).toBeLessThan(nav.indexOf("Recommended actions"));
    expect(nav.indexOf("Recommended actions")).toBeLessThan(nav.indexOf("E-valuation"));
  });
  it("shows a count beside Recommended actions only when there is something waiting", () => {
    expect(nav).toContain('item.href === "/account/actions" && actionsCount > 0');
    expect(nav).toContain("actionsCount = 0");
  });
  it("the count has a screen reader label", () => {
    expect(nav).toContain("waiting for you");
  });
  it("the shell uses the menu that carries the count", () => {
    expect(shell).toContain('import AccountNavWithCount from "@/components/crm/AccountNavWithCount";');
    expect(shell).toContain("<AccountNavWithCount />");
    expect(shell).not.toContain("<AccountNav />");
  });
});

describe("menu count", () => {
  const src = read("src/components/crm/AccountNavWithCount.tsx");
  it("reads one database function and never breaks the page", () => {
    expect(src).toContain('rpc("vh_actions_badge_count")');
    expect(src).toContain("catch");
    expect(src).toContain("count = 0");
  });
  it("is capped so it stays small", () => {
    expect(src).toContain("Math.min(Math.floor(data), 99)");
  });
  it("only reads, and never redirects", () => {
    expect(src).not.toMatch(/insert\(|update\(|delete\(|redirect\(|sendEmail|fetch\(/);
  });
  it("says it is not the full list", () => {
    expect(src).toContain("The Recommended actions page has the full list");
  });
});

describe("badge panel", () => {
  const panel = read("src/components/listings/documents/BadgeStatus.tsx");
  it("uses the rule that includes the street address check", () => {
    expect(panel).toContain('import { badgeReadiness } from "@/lib/documents/badge-rule";');
    expect(panel).not.toContain('import { badgeReadiness, BADGE_DISCLAIMER } from "@/lib/documents/readiness";');
  });
  it("reads only what the rule needs, from the seller's own listing", () => {
    expect(panel).toContain("reveals_address, requires_seller_approval");
    expect(panel).toContain("display_address_masked");
    expect(panel).toContain('.eq("member_id", user.id)');
  });
  it("tells the seller when buyers must ask first, and that it does not stop the badge", () => {
    expect(panel).toContain("r.approvalNotes.length > 0");
    expect(panel).toContain("does not stop the badge");
  });
  it("never sends file paths to the browser", () => {
    expect(panel).not.toContain("file_path");
  });
});

describe("rule and notices", () => {
  const rule = read("src/lib/documents/badge-rule.ts");
  it("the rule is plain code with no database or browser access", () => {
    expect(rule).not.toMatch(/supabase|server-only|next\//);
  });
  it("treats a missing address setting as hidden, as the database does", () => {
    expect(rule).toContain("addressMasked !== false");
  });
  it("buyers are told some documents may need the seller's approval", () => {
    expect(read("src/components/listings/documents/ListingDocuments.tsx")).toContain("Some documents may need the seller&apos;s approval first.");
  });
  it("the information pack notice mentions the badge, and keeps its earlier wording", () => {
    const notice = read("src/components/listings/documents/GatedDocsNotice.tsx");
    expect(notice).toContain("it also stops the badge");
    expect(notice).toContain("upload a copy with the address removed from the file itself");
  });
});
