// src/components/pricing/pricing-copy.test.ts
// Guards the approved launch prices and the pricing wording decisions (Commercial Pack A).
// Reads source files as text, so it needs no browser and runs quickly.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { PACKS, nzd } from "./packs";
import { firstPayment, firstPaymentText } from "./firstPayment";
import { estimateSavings } from "./savings";

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), "utf8");
const PRICING_PAGE = "src/app/(site)/pricing/page.tsx";

describe("approved launch prices", () => {
  it("uses the approved upfront and monthly fees", () => {
    expect(PACKS.map((p) => [p.id, p.upfront, p.monthly])).toEqual([
      ["starter", 499, 49],
      ["pro", 1490, 129],
      ["elite", 3490, 199],
    ]);
  });

  it("works out the first payment (upfront plus first month)", () => {
    expect(PACKS.map(firstPayment)).toEqual([548, 1619, 3689]);
    expect(firstPaymentText(PACKS[1])).toBe("First payment $1,619 incl. GST");
  });

  it("works out the cost of listing for 1, 2, 3, 6 and 12 months", () => {
    const expected: Record<string, number[]> = {
      starter: [548, 597, 646, 793, 1087],
      pro: [1619, 1748, 1877, 2264, 3038],
      elite: [3689, 3888, 4087, 4684, 5878],
    };
    for (const months of [1, 2, 3, 6, 12]) {
      const idx = [1, 2, 3, 6, 12].indexOf(months);
      for (const r of estimateSavings(1_200_000, months).packs) {
        expect(r.total, `${r.pack.id} ${months} months`).toBe(expected[r.pack.id][idx]);
      }
    }
  });

  it("formats dollars the way the pages show them", () => {
    expect(nzd(1490)).toBe("$1,490");
  });
});

describe("pricing wording", () => {
  const page = read(PRICING_PAGE);

  it("pricing page recommends, rather than claims popularity", () => {
    expect(page).not.toContain("Most popular");
    expect(page).toContain("Recommended");
  });

  it("pricing page no longer promises upgrades or a small monthly fee", () => {
    expect(page).not.toContain("Upgrade anytime");
    expect(page).not.toContain("small monthly fee");
  });

  it("pricing page shows the first payment and says what is extra", () => {
    expect(page).toContain("firstPayment");
    expect(page).toContain("All prices include GST");
    expect(page).toContain("advertising spend");
  });

  it("FAQs no longer call the monthly fee small", () => {
    expect(read("src/components/help/faqs.ts")).not.toContain("small monthly fee");
  });

  it("comparison and calculator do not claim the lowest fees or equal outcomes", () => {
    const compare = read("src/app/(site)/compare/page.tsx");
    const calc = read("src/components/pricing/SavingsCalculator.tsx");
    expect(compare).not.toContain("Same sale");
    expect(compare).not.toContain("lowest commission structure");
    expect(calc).not.toContain("lowest commission structure");
    expect(calc).not.toContain("You keep at least");
    expect(read("src/components/pricing/PackQuiz.tsx")).not.toContain("keep at least");
  });

  it("sign-up and quiz show the first payment", () => {
    expect(read("src/app/auth/sign-up/page.tsx")).toContain("firstPayment");
    expect(read("src/components/pricing/PackQuiz.tsx")).toContain("firstPayment");
    expect(read("src/components/home/HomePacks.tsx")).toContain("firstPayment");
  });
});

describe("old prices are gone from customer-facing pricing files", () => {
  const OLD = /\$649\b|\$1,990\b|\$3,990\b|\$99\b|\$149\b/;
  const files = [
    PRICING_PAGE,
    "src/app/(site)/compare/page.tsx",
    "src/app/auth/sign-up/page.tsx",
    "src/components/help/faqs.ts",
  ];
  for (const dir of ["src/components/pricing", "src/components/home"]) {
    for (const f of readdirSync(join(root, dir))) {
      if (/\.tsx?$/.test(f) && !/\.test\./.test(f)) files.push(`${dir}/${f}`);
    }
  }
  it("has no old price typed in", () => {
    for (const f of files) {
      expect(OLD.test(read(f)), `${f} still contains an old price`).toBe(false);
    }
  });
});
