// Guards the wording and wiring CRM C2B adds. Reads source text only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");

describe("Ready to buy wiring", () => {
  it("the information pack page shows the badge status panel", () => {
    const page = read("src/app/(authenticated)/account/listings/[id]/information-pack/page.tsx");
    expect(page).toContain("<BadgeStatus listingId={listing.id} />");
    expect(page).not.toContain("not yet based on this checklist");
  });

  it("buyers see the badge disclaimer beside the documents", () => {
    expect(read("src/components/listings/documents/ListingDocuments.tsx")).toContain("does not certify");
  });

  it("the listing card explains the badge on hover", () => {
    expect(read("src/app/buy/ListingCard.tsx")).toContain('title="Essential property documents prepared and available"');
  });

  it("the wizard no longer says a LIM and title unlock the badge", () => {
    expect(read("src/components/listings/wizard/steps/Step4Disclosures.tsx")).not.toContain("unlocks the <strong>Ready to buy</strong>");
    expect(read("src/components/listings/wizard/steps/Step5Review.tsx")).not.toContain("Add a LIM, title and weathertightness disclosure to unlock Ready to buy.");
  });

  it("the older hint no longer says a LIM and title earn the badge", () => {
    const hint = read("src/components/listings/documents/ReadyToBuyHint.tsx");
    expect(hint).not.toContain("get a Ready to buy badge");
    expect(hint).toContain("privacy-reviewed");
  });
});
