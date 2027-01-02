// src/components/home/homepage-regression.test.ts
// Guards the homepage copy and behaviour decisions from the design review (H01 to H20).
// Updated on 2 January 2027 for the brand platform: the headline is now "Keep the commission. We'll show you how."
// These read the source files as text, so they need no browser and run quickly.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = process.cwd();
const read = (rel: string) => readFileSync(join(root, rel), "utf8");

const HOME_DIR = "src/components/home";
const PAGE = "src/app/(site)/page.tsx";

function homeSources(): Record<string, string> {
  const out: Record<string, string> = { [PAGE]: read(PAGE) };
  for (const f of readdirSync(join(root, HOME_DIR))) {
    if (/\.tsx?$/.test(f) && !f.endsWith(".test.ts")) out[`${HOME_DIR}/${f}`] = read(`${HOME_DIR}/${f}`);
  }
  return out;
}

describe("homepage copy", () => {
  const page = read(PAGE);

  it("uses the new headline and no old one", () => {
    expect(page).toContain("Keep the commission.");
    expect(page).not.toContain("Keep more of its value.");
  });

  it("reads the starting price from packs.ts, not typed in", () => {
    expect(page).toContain("STARTING_PACK");
    expect(page).not.toContain("$499");
    expect(page).not.toContain("$1,490");
  });

  it("is a server page with its own metadata", () => {
    expect(page.trimStart().startsWith('"use client"')).toBe(false);
    expect(page).toContain("export const metadata");
  });

  it("keeps the hero photo still", () => {
    expect(page).not.toContain("rotate-1");
  });

  it("makes the free valuation the main final action", () => {
    const cta = page.slice(page.indexOf("FINAL CALL TO ACTION"));
    expect(cta.indexOf("Get my free valuation")).toBeGreaterThan(-1);
    expect(cta.indexOf("Get my free valuation")).toBeLessThan(cta.indexOf("Start my sale"));
  });

  it("avoids retired or unconfirmed wording across the home components", () => {
    const banned = [
      "Most popular",
      "Upgrade anytime",
      "Identity-verified buyers",
      "Ready to buy",
      "Trade Me",
      "realestate.co.nz",
      "HouGarden",
      "Same sale. You keep the commission.",
      "Keep more of its value.",
    ];
    for (const [file, text] of Object.entries(homeSources())) {
      for (const phrase of banned) {
        expect(text.includes(phrase), `${file} still contains "${phrase}"`).toBe(false);
      }
    }
  });

  it("uses the agreed safety and comparison wording", () => {
    expect(read(`${HOME_DIR}/SafetySection.tsx`)).toContain("Identity checks before offers");
    expect(read(`${HOME_DIR}/CompareSection.tsx`)).toContain("Compare your selling options");
  });

  it("labels made-up preview data", () => {
    expect(read(`${HOME_DIR}/FeatureBento.tsx`)).toContain("Example preview");
    expect(read(`${HOME_DIR}/SequenceVisual.tsx`)).toContain("Example preview");
  });

  it("promotes the Help me choose a pack quiz", () => {
    expect(read(`${HOME_DIR}/HomePacks.tsx`)).toContain("/pricing/quiz");
    expect(page).toContain("/pricing/quiz");
  });
});

describe("navigation", () => {
  it("does not repeat Start my sale inside the mobile menu", () => {
    expect(read("src/components/SiteMobileMenu.tsx")).not.toContain("Start my sale");
  });

  it("puts the free valuation first on the phone bar", () => {
    const bar = read(`${HOME_DIR}/StickyPhoneBar.tsx`);
    expect(bar.indexOf("Free valuation")).toBeGreaterThan(-1);
    expect(bar.indexOf("Free valuation")).toBeLessThan(bar.indexOf("Start my sale"));
  });
});

describe("accessibility", () => {
  it("respects reduced motion", () => {
    expect(read("src/app/globals.css")).toContain("prefers-reduced-motion");
  });

  it("hero address box is a labelled combobox that cancels outdated requests", () => {
    const hero = read(`${HOME_DIR}/HeroAddressSearch.tsx`);
    expect(hero).toContain('role="combobox"');
    expect(hero).toContain("AbortController");
    expect(hero).toContain("controller.abort()");
    expect(hero).toContain('id="hero-address"');
  });
});

describe("savings wording and maths", () => {
  it("calculator says Estimated fee savings and allows 12 months and an exact price", () => {
    const calc = read("src/components/pricing/SavingsCalculator.tsx");
    expect(calc).toContain("Estimated fee savings");
    expect(calc).not.toContain("You keep at least");
    expect(calc).toContain("MAX_MONTHS");
    expect(calc).toContain("parsePrice");
  });

  it("the How it works preview no longer hard-codes savings", () => {
    const seq = read(`${HOME_DIR}/SequenceVisual.tsx`);
    for (const fixed of ["$30,000", "$28,010", "$1,490", "(2.5%)"]) {
      expect(seq.includes(fixed), `SequenceVisual still contains ${fixed}`).toBe(false);
    }
    expect(seq).toContain("estimateSavings");
  });
});

describe("valuation wording", () => {
  it("shows a short disclaimer beside the result", () => {
    expect(read("src/components/valuation/ValuationResultCard.tsx")).toContain("ESTIMATE_NOTE_SHORT");
  });

  it("does not assume the range only extends upwards", () => {
    const bar = read("src/components/valuation/ValuationRangeBar.tsx");
    expect(bar).not.toContain("more room above");
    expect(bar).toContain("higher or lower");
  });
});
