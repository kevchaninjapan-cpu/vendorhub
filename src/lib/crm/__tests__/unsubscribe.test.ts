import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("server-only", () => ({}));

import { unsubscribeToken, verifyUnsubscribe, unsubscribeUrl } from "../unsubscribe";

const L = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";

beforeEach(() => {
  process.env.UNSUBSCRIBE_SECRET = "test-secret-that-is-long-enough-123456";
  process.env.NEXT_PUBLIC_SITE_URL = "https://vendorhub.co.nz";
});

describe("unsubscribe links", () => {
  it("accepts a genuine link", () => {
    expect(verifyUnsubscribe(L, B, unsubscribeToken(L, B))).toBe(true);
  });

  it("rejects a tampered token", () => {
    const t = unsubscribeToken(L, B);
    const bad = (t[0] === "A" ? "B" : "A") + t.slice(1);
    expect(verifyUnsubscribe(L, B, bad)).toBe(false);
    expect(verifyUnsubscribe(L, B, "")).toBe(false);
  });

  it("rejects a token used for someone else", () => {
    expect(verifyUnsubscribe(B, L, unsubscribeToken(L, B))).toBe(false);
  });

  it("rejects ids that aren't uuids", () => {
    expect(verifyUnsubscribe("1", B, unsubscribeToken(L, B))).toBe(false);
  });

  it("changes when the secret changes", () => {
    const t = unsubscribeToken(L, B);
    process.env.UNSUBSCRIBE_SECRET = "a-completely-different-secret-987654";
    expect(verifyUnsubscribe(L, B, t)).toBe(false);
  });

  it("refuses to make links without a proper secret", () => {
    process.env.UNSUBSCRIBE_SECRET = "short";
    process.env.CRON_SECRET = "";
    expect(() => unsubscribeToken(L, B)).toThrow();
  });

  it("points at VendorHub", () => {
    expect(unsubscribeUrl(L, B).startsWith("https://vendorhub.co.nz/unsubscribe?")).toBe(true);
  });
});