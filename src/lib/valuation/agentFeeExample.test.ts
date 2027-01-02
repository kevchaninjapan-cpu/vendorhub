// src/lib/valuation/agentFeeExample.test.ts
// Checks the two published commission structures behind the "what agent commission can cost" examples.
// Every expected figure is worked out by hand from the structure, before GST unless it says otherwise.
import { describe, expect, it } from "vitest";
import {
  AGENT_FEE_STRUCTURES,
  EXAMPLE_FEES_CHECKED,
  EXAMPLE_HIGH_STRUCTURE,
  EXAMPLE_LOW_STRUCTURE,
  agentFeeBreakdown,
  agentFeeExampleRange,
  lowestStructure,
  ratePct,
} from "./agentFees";

describe("the two example structures", () => {
  it("the lower one is 3% of the first $400,000 and 2% of the rest, with no admin fee or minimum", () => {
    expect(EXAMPLE_LOW_STRUCTURE.firstTierRate).toBe(0.03);
    expect(EXAMPLE_LOW_STRUCTURE.firstTierCap).toBe(400_000);
    expect(EXAMPLE_LOW_STRUCTURE.remainderRate).toBe(0.02);
    expect(EXAMPLE_LOW_STRUCTURE.adminFee).toBe(0);
    expect(EXAMPLE_LOW_STRUCTURE.minimumFee).toBeUndefined();
  });

  it("the higher one is 3.95% of the first $400,000 and 2% of the rest, with an $11,000 minimum and no admin fee", () => {
    expect(EXAMPLE_HIGH_STRUCTURE.firstTierRate).toBe(0.0395);
    expect(EXAMPLE_HIGH_STRUCTURE.firstTierCap).toBe(400_000);
    expect(EXAMPLE_HIGH_STRUCTURE.remainderRate).toBe(0.02);
    expect(EXAMPLE_HIGH_STRUCTURE.minimumFee).toBe(11_000);
    expect(EXAMPLE_HIGH_STRUCTURE.adminFee).toBe(0);
  });

  it("formats the rates the way the pages show them", () => {
    expect([0.03, 0.0395, 0.02].map(ratePct)).toEqual(["3%", "3.95%", "2%"]);
  });

  it("says when the rates were last checked", () => {
    expect(EXAMPLE_FEES_CHECKED).toMatch(/^\d{1,2} [A-Z][a-z]+ \d{4}$/);
  });
});

describe("the example range", () => {
  it("$800,000: 3% of 400,000 is 12,000 and 2% of 400,000 is 8,000, so 20,000. The higher is 15,800 plus 8,000, so 23,800", () => {
    const r = agentFeeExampleRange(800_000);
    expect([r.low, r.high]).toEqual([20_000, 23_800]);
    expect([r.lowInclGst, r.highInclGst]).toEqual([23_000, 27_370]);
  });

  it("$600,000: 12,000 plus 4,000, and 15,800 plus 4,000", () => {
    const r = agentFeeExampleRange(600_000);
    expect([r.low, r.high, r.lowInclGst, r.highInclGst]).toEqual([16_000, 19_800, 18_400, 22_770]);
  });

  it("$1,000,000: 12,000 plus 12,000, and 15,800 plus 12,000", () => {
    const r = agentFeeExampleRange(1_000_000);
    expect([r.low, r.high, r.lowInclGst, r.highInclGst]).toEqual([24_000, 27_800, 27_600, 31_970]);
  });

  it("$1,500,000: 12,000 plus 22,000, and 15,800 plus 22,000", () => {
    const r = agentFeeExampleRange(1_500_000);
    expect([r.low, r.high, r.lowInclGst, r.highInclGst]).toEqual([34_000, 37_800, 39_100, 43_470]);
  });

  it("$1,200,000: the higher figure with GST is the number the calculator used to show", () => {
    const r = agentFeeExampleRange(1_200_000);
    expect([r.low, r.high, r.lowInclGst, r.highInclGst]).toEqual([28_000, 31_800, 32_200, 36_570]);
  });

  it("the minimum applies to the higher structure on a low price, and never to the lower one", () => {
    const r = agentFeeExampleRange(200_000);
    expect(r.low).toBe(6_000);
    expect(r.high).toBe(11_000);
    expect(r.highWorking.minimumApplied).toBe(true);
    expect(r.lowWorking.minimumApplied).toBe(false);
  });

  it("the lower figure is never above the higher one, at any price", () => {
    for (let p = 100_000; p <= 20_000_000; p += 137_500) {
      const r = agentFeeExampleRange(p);
      expect(r.low, `price ${p}`).toBeLessThanOrEqual(r.high);
      expect(r.lowInclGst, `price ${p}`).toBeLessThanOrEqual(r.highInclGst);
    }
  });

  it("adds exactly 15% GST, rounded to the dollar", () => {
    for (const p of [350_000, 775_000, 912_500, 2_345_000]) {
      const r = agentFeeExampleRange(p);
      expect(r.lowInclGst).toBe(Math.round(r.low * 1.15));
      expect(r.highInclGst).toBe(Math.round(r.high * 1.15));
    }
  });

  it("has no admin fee in either figure", () => {
    const r = agentFeeExampleRange(900_000);
    expect(r.lowWorking.adminFee).toBe(0);
    expect(r.highWorking.adminFee).toBe(0);
  });

  it("gives zero for a price that is not a number", () => {
    const r = agentFeeExampleRange(Number.NaN);
    expect([r.low, r.high, r.lowInclGst, r.highInclGst]).toEqual([0, 0, 0, 0]);
  });
});

describe("the existing fee list is unchanged, so other pages keep their figures", () => {
  it("still has the four structures, and the lowest at $1.2 million is still A", () => {
    expect(AGENT_FEE_STRUCTURES.map((s) => s.id)).toEqual(["A", "B", "C", "D"]);
    expect(lowestStructure(1_200_000).id).toBe("A");
    expect(agentFeeBreakdown(1_200_000).total).toBe(36_570);
  });
});
