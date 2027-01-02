// src/components/pricing/workedExample.test.ts
// Checks the four-price example that sits beside "What you pay".
import { describe, expect, it } from "vitest";
import { PACKS, packTotal } from "./packs";
import { DEFAULT_MONTHS } from "./savings";
import { WORKED_MONTHS, WORKED_PRICES, assumptionsText, workedExample, yearTotal } from "./workedExample";

describe("the worked example", () => {
  const rows = workedExample();

  it("uses the four agreed sale prices and three months", () => {
    expect(WORKED_PRICES).toEqual([600_000, 800_000, 1_000_000, 1_500_000]);
    expect(WORKED_MONTHS).toBe(3);
    expect(DEFAULT_MONTHS).toBe(3);
    expect(rows.map((r) => r.price)).toEqual([600_000, 800_000, 1_000_000, 1_500_000]);
  });

  it("shows the example commission before GST, and with GST beneath it", () => {
    expect(rows.map((r) => [r.low, r.high])).toEqual([[16_000, 19_800], [20_000, 23_800], [24_000, 27_800], [34_000, 37_800]]);
    expect(rows.map((r) => [r.lowInclGst, r.highInclGst])).toEqual([[18_400, 22_770], [23_000, 27_370], [27_600, 31_970], [39_100, 43_470]]);
  });

  it("shows each pack's cost for three months, GST included", () => {
    for (const r of rows) expect(r.packs.map((p) => [p.id, p.total])).toEqual([["starter", 646], ["pro", 1_877], ["elite", 4_087]]);
  });

  it("reads the pack costs from packs.ts, not typed in", () => {
    for (const r of rows) for (const p of r.packs) expect(p.total).toBe(packTotal(PACKS.find((x) => x.id === p.id)!, 3));
  });

  it("can be asked for other prices and months", () => {
    const one = workedExample([800_000], 6);
    expect(one.length).toBe(1);
    expect(one[0].packs.map((p) => p.total)).toEqual([793, 2_264, 4_684]);
  });

  it("gives the cost of a full year", () => {
    expect([yearTotal("starter"), yearTotal("pro"), yearTotal("elite")]).toEqual([1_087, 3_038, 5_878]);
  });
});

describe("the assumptions under the table", () => {
  const text = assumptionsText();

  it("say where the lower figure comes from, and that its GST treatment is not stated", () => {
    expect(text).toContain("Settled");
    expect(text).toContain("does not say whether its example includes GST");
  });

  it("describe both structures from the same numbers the figures use", () => {
    expect(text).toContain("3% of the first $400,000 plus 2% of the rest");
    expect(text).toContain("3.95% of the first $400,000 plus 2% of the rest with a $11,000 minimum");
  });

  it("say what is left out, that the monthly fee keeps running, and when it was checked", () => {
    expect(text).toContain("admin fee or marketing");
    expect(text).toContain("a longer sale costs more: Elite for 12 months is $5,878");
    expect(text).toContain("Checked 2 January 2027.");
  });

  it("name no agent or agency, and make no promise", () => {
    expect(text).not.toMatch(/Barfoot|Harcourts|Ray White|Bayleys|Trade Me/i);
    expect(text).not.toMatch(/you will save|save thousands|guarantee/i);
  });
});
