// src/components/home/brand-claims.test.ts
// Guards the brand platform decisions (reference document, version 5) that sit in the home page, help pages and packs.
// Reads source files as text, so it needs no browser and runs quickly.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { getPillars, PILLAR_SMALL_PRINT } from "../../lib/brand/pillars";
import { CHANNEL_ADDRESSES_LIVE } from "../../lib/brand/gates";

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

const PAGE = "src/app/(site)/page.tsx";
const HOME_DIR = "src/components/home";

/** Customer-facing files that carry brand wording. */
function wordingFiles(): string[] {
  const files = [PAGE, "src/components/help/faqs.ts", "src/components/pricing/packs.ts", "src/lib/brand/pillars.ts"];
  for (const f of readdirSync(join(root, HOME_DIR))) {
    if (/\.tsx?$/.test(f) && !/\.test\./.test(f)) files.push(`${HOME_DIR}/${f}`);
  }
  return files;
}

describe("the hero", () => {
  const page = read(PAGE);

  it("says Keep the commission, and the fee line comes straight after it", () => {
    expect(page).toContain("Keep the commission.");
    expect(page).toContain("show you how.");
    const h1 = page.indexOf("Keep the commission.");
    const fee = page.indexOf("No sales commission. Never a percentage.");
    const address = page.indexOf("<HeroAddressSearch");
    expect(fee).toBeGreaterThan(h1);
    expect(fee).toBeLessThan(address);
  });

  it("carries the fixed-fee line in full, with the price read from packs.ts and what is not included", () => {
    expect(page).toContain("startingPriceText()");
    expect(page).toContain("GST included.");
    expect(page).toContain("extra and not included.");
    expect(page).not.toContain("$499");
  });

  it("keeps the approved line under the headline", () => {
    expect(page).toContain("One property. Every marketing channel. One place to manage your sale.");
  });

  it("gives buyers a clear route", () => {
    expect(page).toContain("Looking to buy? Browse homes for sale");
  });

  it("keeps the approved trust line and the reminder about when it may be published", () => {
    expect(page).toContain('"NZ-owned and operated"');
    expect(page).toContain("Companies Office");
  });

  it("ends with Ready to sell your way", () => {
    expect(page).toContain("sell your way?");
    expect(page).not.toContain("more of your sale price");
  });
});

describe("claims that are not built, or not approved, stay off the site", () => {
  const BANNED: [RegExp, string][] = [
    [/auto-repl/i, "auto-replies (nothing is sent to buyers automatically)"],
    [/automated follow/i, "automated follow-ups"],
    [/Full automation/, "full automation"],
    [/contract-ready/i, "contract-ready documents"],
    [/Keep more of its value/, "the retired headline"],
    [/Done-For-You|Do-With-You/, "the dropped pack names"],
    [/demystif/i, "demystify"],
    [/save thousands|sell for more|sell faster|one-stop/i, "unsupported promises"],
    [/No sale commission/, "the old wording (it is now No sales commission)"],
  ];
  for (const file of wordingFiles()) {
    it(`${file} has none of them`, () => {
      const text = read(file);
      for (const [re, what] of BANNED) expect(re.test(text), `${file} contains ${what}`).toBe(false);
    });
  }

  it("the pricing page uses the new wording too", () => {
    expect(read("src/app/(site)/pricing/page.tsx")).not.toContain("no sale commission");
    expect(read("src/components/pricing/startingPrice.ts")).toContain("No sales commission.");
  });
});

describe("the four pillars", () => {
  it("are the approved four, in order", () => {
    const p = getPillars(false);
    expect(p.map((x) => x.title)).toEqual([
      "Simple, from listing to settlement",
      "Deal directly, and see who is serious",
      "See what is working",
      "Fixed fee, not a percentage",
    ]);
    expect(p.every((x) => x.points.length >= 2 && x.promise.length > 0)).toBe(true);
  });

  it("say never a percentage, and keep the support line for 'see who is serious'", () => {
    const p = getPillars(false);
    expect(p[3].promise).toContain("Never a percentage");
    expect(p[1].promise).toContain("See who is serious");
    expect(p[1].points.join(" ")).toContain("based on what they do on your property");
  });

  it("do not claim an identity check confirms finance", () => {
    expect(getPillars(false)[1].points.join(" ")).toContain("not their finance");
  });

  it("say only what works today for channels until the switch is on", () => {
    const off = getPillars(false)[2].points.join(" ");
    expect(off).not.toContain("contact address");
    expect(off).not.toContain("first came through");
    const on = getPillars(true)[2].points.join(" ");
    expect(on).toContain("its own contact address");
    expect(on).toContain("first came through");
  });

  it("follow the switch, which starts off", () => {
    expect(typeof CHANNEL_ADDRESSES_LIVE).toBe("boolean");
    expect(read("src/components/home/Pillars.tsx")).toContain("getPillars()");
    expect(read("src/lib/brand/pillars.ts")).toContain("CHANNEL_ADDRESSES_LIVE");
  });

  it("explain that a channel is how someone first got in touch", () => {
    expect(PILLAR_SMALL_PRINT).toContain("do not prove where they found your home");
    expect(read("src/components/home/Pillars.tsx")).toContain("PILLAR_SMALL_PRINT");
  });

  it("sit on the home page after How it works", () => {
    const page = read(PAGE);
    expect(page.indexOf("<Pillars")).toBeGreaterThan(page.indexOf("<HowItWorks"));
    expect(page.indexOf("<Pillars")).toBeLessThan(page.indexOf("<FeatureBento"));
  });
});

describe("mock-ups and help wording match what VendorHub does", () => {
  it("the offer mock-up says your lawyer reviews the agreement", () => {
    expect(read(`${HOME_DIR}/SequenceVisual.tsx`)).toContain("Your lawyer reviews the agreement");
  });

  it("the features section shows next steps and reminders for you, and is still labelled as an example", () => {
    const bento = read(`${HOME_DIR}/FeatureBento.tsx`);
    expect(bento).toContain("NextStepsVisual");
    expect(bento).toContain("Reminder for you");
    expect(bento).toContain("Example preview");
    expect(bento).toContain("You send");
  });

  it("the seller help page explains the real Ready to buy badge, and what it does not mean", () => {
    const faqs = read("src/components/help/faqs.ts");
    for (const word of ["building report", "council property file", "seller disclosure statement", "chattels schedule", "weathertightness"]) {
      expect(faqs, `seller badge answer is missing ${word}`).toContain(word);
    }
    expect(faqs).not.toContain("uploads key documents such as the LIM and record of title");
    expect(faqs).not.toContain("has uploaded key documents such as the LIM and record of title");
    expect(faqs).toContain("does not certify the property");
  });

  it("the cost answer says what is not included", () => {
    const faqs = read("src/components/help/faqs.ts");
    expect(faqs).toContain("never a percentage of your sale price");
    expect(faqs).toContain("extra and not included");
  });

  it("the pack lists describe what is built", () => {
    const packs = read("src/components/pricing/packs.ts");
    expect(packs).toContain("Buyer contacts, interest levels and recommended next steps");
    expect(packs).toContain("Follow-up tasks and reminders for you");
  });
});
