// src/components/pricing/brand-pricing.test.ts
// Guards the brand platform decisions (reference document, version 5) on the pricing pages, the calculator, the
// packs, the quiz, the add-ons and the home page. Reads source files as text, so it needs no browser.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

const PRICING = "src/app/(site)/pricing/page.tsx";
const COMPARE = "src/app/(site)/compare/page.tsx";
const HOME = "src/app/(site)/page.tsx";
const CALC = "src/components/pricing/SavingsCalculator.tsx";
const PACKS = "src/components/pricing/packs.ts";
const QUIZ = "src/components/pricing/quiz.ts";
const QUIZ_UI = "src/components/pricing/PackQuiz.tsx";
const ADDONS = "src/components/pricing/AddOns.tsx";
const WHAT = "src/components/pricing/WhatYouPay.tsx";
const WORKED = "src/components/pricing/workedExample.ts";

describe("the pricing page", () => {
  const page = read(PRICING);

  it("shows what you pay before the comparison table", () => {
    expect(page).toContain('import WhatYouPay from "@/components/pricing/WhatYouPay";');
    expect(page.indexOf("<WhatYouPay />")).toBeGreaterThan(-1);
    expect(page.indexOf("<WhatYouPay />")).toBeLessThan(page.indexOf("<CompareTable />"));
  });

  it("says what is extra and not included, and keeps the words the older tests look for", () => {
    expect(page).toContain("extra and not included");
    expect(page).toContain("advertising spend");
    expect(page).toContain("All prices include GST");
  });

  it("leads its promises with no sales commission, never a percentage", () => {
    expect(page).toContain('"No sales commission. Never a percentage"');
    expect(page).not.toContain("No commission on your sale price");
  });
});

describe("the home page", () => {
  const page = read(HOME);

  it("shows what you pay between the features and the packs", () => {
    expect(page).toContain('<WhatYouPay as="band" tone="plain" />');
    expect(page.indexOf("<WhatYouPay")).toBeGreaterThan(page.indexOf("<FeatureBento"));
    expect(page.indexOf("<WhatYouPay")).toBeLessThan(page.indexOf("<HomePacks"));
  });

  it("keeps the sections alternating between plain and tinted", () => {
    const order = ["<HowItWorks", "<Pillars", "<FeatureBento", "<WhatYouPay", "<HomePacks", "<SafetySection", "<CompareSection", "<BuyerSection", "<FaqSection"];
    const tones = order.map((tag) => {
      const i = page.indexOf(tag);
      return /tone="(plain|tint)"/.exec(page.slice(i, i + 140))?.[1];
    });
    expect(tones).toEqual(["tint", "plain", "tint", "plain", "tint", "plain", "tint", "plain", "tint"]);
  });
});

describe("the savings calculator and the comparison", () => {
  const calc = read(CALC);

  it("shows an example of agent commission before GST, with GST added beneath", () => {
    expect(calc).toContain("Example agent commission (before GST)");
    expect(calc).toContain("Example range before GST");
    expect(calc).toContain("With 15% GST added");
    expect(calc).toContain("EXAMPLE_FEES_CHECKED");
  });

  it("no longer calls it typical agent fees, and no longer says keep more of your sale price", () => {
    expect(calc).not.toContain("Typical agent fees");
    expect(calc).not.toContain("typical agent fees");
    expect(calc).not.toContain("Keep more of your sale price");
    expect(calc).not.toContain("lowest commission structure");
    expect(calc).not.toContain("You keep at least");
  });

  it("still says estimated fee savings, and says it is not a quote or a promise", () => {
    expect(calc).toContain("Estimated fee savings");
    expect(calc).toContain("not a quote or a promise of what you will save");
  });

  it("the compare page and the home comparison use the same two examples", () => {
    expect(read(COMPARE)).toContain("before GST");
    expect(read(COMPARE)).not.toContain("Same sale");
    const section = read("src/components/home/CompareSection.tsx");
    expect(section).toContain("agentFeeExampleRange");
    expect(section).not.toContain("agentFeeBreakdown");
    expect(read("src/components/home/SequenceVisual.tsx")).toContain("Example commission, before GST");
  });

  it("the pack quiz says the savings are an example before GST, and what is not included", () => {
    const quiz = read(QUIZ_UI);
    expect(quiz).toContain("an example of agent commission before GST");
    expect(quiz).toContain("advertising on other sites are extra and not included");
    expect(quiz).not.toContain("keep at least");
  });
});

describe("the packs and the quiz only promise what exists", () => {
  const packs = read(PACKS);

  it("the Elite lines and table rows come from the switches, not typed in", () => {
    expect(packs).toContain("...eliteFeatures(),");
    expect(packs).toContain("...eliteCompareRows(),");
    for (const retired of ["Seller-managed offer tools", "Document handover to your lawyer", "Document organisation tools"]) {
      expect(packs, `packs.ts still lists "${retired}"`).not.toContain(retired);
    }
  });

  it("no one is offered administrative help, and Elite is described as extra support", () => {
    expect(packs).not.toContain("administrative");
    expect(read(QUIZ)).not.toContain("administrative");
    expect(packs).toContain("Everything in Pro, plus a polished launch and extra support. You still run the sale.");
    expect(read(QUIZ)).toContain("More support and preparation.");
  });

  it("the quiz says advertising on other sites is not included", () => {
    expect(read(QUIZ)).toContain("advertising on other sites");
  });
});

describe("the add-ons page", () => {
  const addons = read(ADDONS);

  it("uses the add-on switch, so open home hosting and the concierge add-ons stay hidden", () => {
    expect(addons).toContain("addOnVisible(a.id)");
    expect(addons).not.toContain('a.id !== "hosting"');
  });

  it("says what is extra and not included", () => {
    expect(addons).toContain("extra and not included");
    expect(addons).not.toContain("require a separate quote");
  });
});

describe("what you pay", () => {
  const what = read(WHAT);

  it("says what VendorHub charges, what it does not, and what is extra and not included", () => {
    expect(what).toContain("Paid to VendorHub");
    expect(what).toContain("Not charged by VendorHub");
    expect(what).toContain("Extra and not included");
    expect(what).toContain("Never a percentage of your sale price");
  });

  it("names no website, because naming sites waits for the lawyer review", () => {
    expect(what).not.toMatch(/Trade Me|Facebook|Instagram|realestate\.co\.nz/);
  });

  it("says the figures are examples, not quotes, and promises no saving", () => {
    expect(what).toContain("They are not quotes, and");
    expect(what).toContain("not a promise of what you will save");
  });

  it("reads its figures from workedExample.ts, so it always matches the calculator", () => {
    expect(what).toContain('from "./workedExample"');
    expect(read(WORKED)).toContain("agentFeeExampleRange");
  });
});

describe("no retired or unsupported wording in the files this pack changes", () => {
  const BANNED = /save thousands|cheaper than an agent|sell for more|sell faster|one-stop|demystif|auto-repl|automated follow|contract-ready|Done-For-You|Do-With-You|TikTok|Keep more of its value/i;
  for (const file of [PRICING, COMPARE, HOME, CALC, PACKS, QUIZ, QUIZ_UI, ADDONS, WHAT, WORKED, "src/components/home/CompareSection.tsx", "src/components/home/SequenceVisual.tsx"]) {
    it(`${file} has none of it`, () => {
      expect(BANNED.test(read(file)), `${file} contains retired or unsupported wording`).toBe(false);
    });
  }
});
