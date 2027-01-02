// src/components/pricing/savings.test.ts
// Checks the shared savings maths and the "starting from" wording.
// Figures use the approved launch prices (Commercial Pack A) on a $1.2m sale listed for 2 months.
import { describe, expect, it } from "vitest";
import { PACKS } from "./packs";
import { agentFeeBreakdown } from "../../lib/valuation/agentFees";
import { MAX_MONTHS, clampMonths, estimateSavings, parsePrice } from "./savings";
import { startingPriceSentence, startingPriceText } from "./startingPrice";

describe("estimateSavings", () => {
  it("matches the verified figures for a $1.2m sale listed for 2 months", () => {
    const est = estimateSavings(1_200_000, 2);
    expect(est.agentFee).toBe(36_570);
    const byId = Object.fromEntries(est.packs.map((r) => [r.pack.id, r]));
    expect(byId.starter.total).toBe(597);
    expect(byId.pro.total).toBe(1_748);
    expect(byId.elite.total).toBe(3_888);
    expect(byId.starter.saving).toBe(35_973);
    expect(byId.pro.saving).toBe(34_822);
    expect(byId.elite.saving).toBe(32_682);
  });

  it("uses the shared agent fee maths", () => {
    expect(estimateSavings(900_000, 3).agentFee).toBe(agentFeeBreakdown(900_000).total);
  });

  it("allows up to 12 months and adds the monthly fee for each one", () => {
    expect(MAX_MONTHS).toBe(12);
    const est = estimateSavings(1_200_000, 12);
    const starter = est.packs.find((r) => r.pack.id === "starter")!;
    expect(starter.total).toBe(PACKS[0].upfront + PACKS[0].monthly * 12);
    expect(starter.total).toBe(1_087);
  });

  it("never shows a negative saving", () => {
    for (const r of estimateSavings(100_000, 12).packs) {
      expect(r.saving).toBeGreaterThanOrEqual(0);
    }
  });
});

describe("clampMonths", () => {
  it("keeps months between 1 and 12", () => {
    expect(clampMonths(0)).toBe(1);
    expect(clampMonths(13)).toBe(12);
    expect(clampMonths(6)).toBe(6);
    expect(clampMonths(Number.NaN)).toBe(2);
  });
});

describe("parsePrice", () => {
  it("reads typed prices", () => {
    expect(parsePrice("$1,200,000")).toBe(1_200_000);
    expect(parsePrice("1200000")).toBe(1_200_000);
    expect(parsePrice("1.2m")).toBe(1_200_000);
    expect(parsePrice("850k")).toBe(850_000);
  });

  it("rejects text, empty boxes and prices outside the range", () => {
    expect(parsePrice("abc")).toBeNull();
    expect(parsePrice("")).toBeNull();
    expect(parsePrice("50000")).toBeNull();
    expect(parsePrice("25000000")).toBeNull();
  });
});

describe("starting price wording", () => {
  it("reads from packs.ts", () => {
    expect(startingPriceText()).toBe("From $499 upfront + $49/month");
    expect(startingPriceSentence()).toBe("From $499 upfront + $49/month while listed. No sales commission.");
  });
});
