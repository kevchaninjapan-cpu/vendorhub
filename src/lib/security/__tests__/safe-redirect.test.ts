import { describe, it, expect } from "vitest";
import { safeRedirect } from "../safe-redirect";

const FALLBACK = "/account";

describe("safeRedirect", () => {
  it("keeps VendorHub addresses", () => {
    expect(safeRedirect("/account/offers", FALLBACK)).toBe("/account/offers");
    expect(safeRedirect("/listings/auckland/remuera/abc?x=1", FALLBACK)).toBe("/listings/auckland/remuera/abc?x=1");
  });

  it("falls back when nothing is given", () => {
    expect(safeRedirect(null, FALLBACK)).toBe(FALLBACK);
    expect(safeRedirect(undefined, FALLBACK)).toBe(FALLBACK);
    expect(safeRedirect("", FALLBACK)).toBe(FALLBACK);
  });

  it("refuses other websites", () => {
    for (const bad of [
      "https://evil.example",
      "http://evil.example/account",
      "//evil.example",
      "/\\evil.example",
      "javascript:alert(1)",
      "evil.example",
      "/\tevil",
    ]) {
      expect(safeRedirect(bad, FALLBACK)).toBe(FALLBACK);
    }
  });

  it("refuses blocked pages (no sign-in loops)", () => {
    const blocked = ["/signin", "/auth/sign-in", "/sign-in"];
    expect(safeRedirect("/signin", FALLBACK, blocked)).toBe(FALLBACK);
    expect(safeRedirect("/signin?next=/x", FALLBACK, blocked)).toBe(FALLBACK);
    expect(safeRedirect("/auth/sign-in/", FALLBACK, blocked)).toBe(FALLBACK);
    expect(safeRedirect("/signin/forgot-password", FALLBACK, blocked)).toBe(FALLBACK);
    expect(safeRedirect("/signing-tips", FALLBACK, blocked)).toBe("/signing-tips");
  });
});