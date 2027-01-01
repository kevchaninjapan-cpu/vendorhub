// Guards the privacy changes CRM C2A makes to existing files. Reads source text only.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");

describe("document privacy changes", () => {
  const actions = read("src/lib/documents/actions.ts");
  const publicRead = read("src/lib/documents/public-read.ts");
  const buyerList = read("src/components/listings/documents/ListingDocuments.tsx");

  it("download links are short-lived", () => {
    expect(actions).toContain("const SIGNED_URL_TTL_SECONDS = 60;");
    expect(actions).not.toContain("30 * 60");
  });

  it("new uploads do not put the original filename in the storage path", () => {
    expect(actions).toContain("crypto.randomUUID()");
    expect(actions).not.toMatch(/\$\{Date\.now\(\)\}-\$\{safeFileName\(fileName\)\}/);
  });

  it("explains the two new access refusals to buyers", () => {
    expect(actions).toContain("DOCUMENT_NOT_PUBLISHED:");
    expect(actions).toContain("ACCESS_APPROVAL_REQUIRED:");
  });

  it("buyers only see documents that have had their privacy review", () => {
    expect(publicRead).toContain('.eq("privacy_status", "seller_reviewed")');
  });

  it("shows nothing rather than everything if the database change is missing", () => {
    expect(publicRead).toContain("return []");
  });

  it("does not show sellers' original filenames to buyers", () => {
    expect(buyerList).not.toContain("d.file_name");
  });

  it("the seller tabs link to the information pack", () => {
    expect(read("src/components/account/ListingTabs.tsx")).toContain("/information-pack");
  });

  it("the badge hint no longer promises a badge from uploads alone", () => {
    expect(read("src/components/listings/documents/ReadyToBuyHint.tsx")).toContain("privacy-reviewed");
  });

  it("actions for the pack never send file paths to the browser", () => {
    const page = read("src/app/(authenticated)/account/listings/[id]/information-pack/page.tsx");
    expect(page).not.toContain("file_path");
  });
});
