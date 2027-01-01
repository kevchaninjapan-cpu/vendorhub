// src/lib/stripe/billing-rules.test.ts
// Guards the payment safety rules added in Commercial Pack F.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  amountFromCents,
  assertPaymentsAllowed,
  isLiveKey,
  isMissingResource,
  monthlyFeeText,
  stopReasonFor,
} from "./billing-rules";

const read = (rel: string) => readFileSync(join(process.cwd(), rel), "utf8");

describe("live payment guard", () => {
  it.each([
    ["sk_live_abc123", true],
    ["rk_live_abc123", true],
    ["sk_test_abc123", false],
    ["rk_test_abc123", false],
    ["", false],
    [undefined, false],
  ])("isLiveKey(%s) is %s", (key, expected) => {
    expect(isLiveKey(key as string | undefined)).toBe(expected);
  });

  it("allows test keys", () => {
    expect(() => assertPaymentsAllowed("sk_test_abc123", undefined)).not.toThrow();
  });

  it.each([undefined, "", "false", "TRUE", "1", "yes"])("blocks a live key when the switch is %s", (flag) => {
    expect(() => assertPaymentsAllowed("sk_live_abc123", flag)).toThrow(/switched off/);
  });

  it("allows a live key only when the switch is exactly true", () => {
    expect(() => assertPaymentsAllowed("sk_live_abc123", "true")).not.toThrow();
  });
});

describe("when the monthly fee stops", () => {
  it("stops for sold and withdrawn listings only", () => {
    expect(stopReasonFor("sold")).toBe("sold");
    expect(stopReasonFor("withdrawn")).toBe("withdrawn");
    for (const s of ["live", "under_offer", "pending_review", "payment_hold", "draft", "rejected", null, undefined]) {
      expect(stopReasonFor(s)).toBeNull();
    }
  });
});

describe("recorded monthly amount", () => {
  it("turns cents into dollars", () => {
    expect(amountFromCents(4900)).toBe(49);
    expect(amountFromCents(12900)).toBe(129);
    expect(amountFromCents(19900)).toBe(199);
    expect(amountFromCents(12950)).toBe(129.5);
  });

  it.each([null, undefined, 0, -5, Number.NaN])("ignores %s", (v) => {
    expect(amountFromCents(v as number | null | undefined)).toBeNull();
  });

  it("shows the agreed amount", () => {
    expect(monthlyFeeText(129)).toBe("$129 a month until sold");
    expect(monthlyFeeText(129.5)).toBe("$129.50 a month until sold");
  });

  it("does not guess when no amount was recorded", () => {
    expect(monthlyFeeText(null)).toContain("invoices");
    expect(monthlyFeeText(undefined)).not.toMatch(/\$\d/);
  });
});

describe("Stripe errors", () => {
  it("recognises a missing resource", () => {
    expect(isMissingResource({ code: "resource_missing" })).toBe(true);
    expect(isMissingResource({ statusCode: 404 })).toBe(true);
    expect(isMissingResource(new Error("boom"))).toBe(false);
    expect(isMissingResource(null)).toBe(false);
  });
});

describe("source guards", () => {
  const server = read("src/lib/stripe/server.ts");
  const actions = read("src/lib/listings/actions.ts");
  const billingPage = read("src/app/(authenticated)/account/billing/page.tsx");

  it("Stripe client checks the live payment switch", () => {
    expect(server).toContain("assertPaymentsAllowed(key");
  });

  it("renewal handler stops billing for sold and withdrawn listings", () => {
    expect(server).toContain("stopReasonFor(");
    expect(server).toContain("export async function cancelListingBilling");
  });

  it("withdrawing a listing stops billing before the listing is changed", () => {
    const fn = actions.slice(actions.indexOf("export async function withdrawListing"));
    const stop = fn.indexOf("cancelListingBilling(listingId");
    const change = fn.indexOf('status: "withdrawn"');
    expect(stop).toBeGreaterThan(-1);
    expect(change).toBeGreaterThan(stop);
    expect(fn).toContain("payment_hold");
  });

  it("billing page shows the recorded fee, not the catalogue price", () => {
    expect(billingPage).toContain("monthlyFeeText(");
    expect(billingPage).not.toContain("nzd(pack.monthly)");
  });
});
