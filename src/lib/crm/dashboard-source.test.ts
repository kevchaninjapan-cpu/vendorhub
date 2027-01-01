// Guards the wiring, wording and safety of the dashboard summary and the address notice. Reads source text only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");

describe("account page", () => {
  const page = read("src/app/(authenticated)/account/page.tsx");

  it("shows the summary to sellers only, and hides offers it already shows elsewhere", () => {
    expect(page).toContain('import ActionsSummary from "@/components/crm/ActionsSummary";');
    expect(page).toContain("{isSeller ? <ActionsSummary skipOffers={waiting > 0} /> : null}");
  });
  it("puts the summary above the offers notice", () => {
    expect(page.indexOf("<ActionsSummary")).toBeLessThan(page.indexOf("Offers waiting for a reply"));
  });
  it("no longer says a LIM and title earn the Ready to buy badge", () => {
    expect(page).not.toContain("Upload a LIM and record of title to earn the Ready to buy badge");
    expect(page).toContain("Prepare your information pack");
  });
});

describe("dashboard summary", () => {
  const summary = read("src/components/crm/ActionsSummary.tsx");

  it("shows only urgent and high items", () => {
    expect(summary).toContain('r.priority === "urgent" || r.priority === "high"');
    expect(summary).not.toMatch(/"medium"|"low"|"positive"/);
  });
  it("never breaks the page, but lets a sign-in redirect through", () => {
    expect(summary).toContain("catch (e)");
    expect(summary).toContain("NEXT_REDIRECT");
  });
  it("sends nothing and changes nothing", () => {
    expect(summary).not.toMatch(/fetch\(|sendEmail|rpc\(|insert\(|update\(|delete\(/);
  });
  it("links to the full list", () => {
    expect(summary).toContain('href="/account/actions"');
  });
});

describe("information pack address notice", () => {
  const page = read("src/app/(authenticated)/account/listings/[id]/information-pack/page.tsx");
  const notice = read("src/components/listings/documents/GatedDocsNotice.tsx");

  it("appears straight after the badge panel, and the badge panel is still there", () => {
    expect(page).toContain("<BadgeStatus listingId={listing.id} />");
    expect(page.indexOf("<GatedDocsNotice")).toBeGreaterThan(page.indexOf("<BadgeStatus"));
    expect(page).toContain("<GatedDocsNotice listingId={listing.id} />");
  });
  it("only reads the signed-in seller's own listing", () => {
    expect(notice).toContain('.eq("member_id", user.id)');
  });
  it("never sends file paths to the browser", () => {
    expect(notice).not.toContain("file_path");
  });
  it("tells the seller what to do", () => {
    expect(notice).toContain("upload a copy with the address removed from the file itself");
  });
});

describe("recommendation changes", () => {
  const server = read("src/lib/crm/recommendations-server.ts");
  const engine = read("src/lib/crm/recommendations.ts");

  it("reads only the signed-in seller's confirmed links and email replies", () => {
    expect(server).toContain('db.from("vh_contact_links")');
    expect(server).toContain('.eq("status", "same")');
    expect(server).toContain('db.from("vh_external_replies")');
    expect(server).toContain('["queued", "processing", "sent"]');
  });
  it("counts a document as needing approval only through the shared rule", () => {
    expect(server).toContain("gatedByAddress(docs, l.display_address_masked !== false)");
  });
  it("still skips a listing it cannot read rather than guessing", () => {
    expect(server).toContain("skipped++");
  });
  it("the rules engine stays plain code", () => {
    expect(engine).not.toMatch(/supabase|server-only|next\//);
  });
});
