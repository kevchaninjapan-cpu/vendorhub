// src/lib/brand/elite.test.ts
// Checks that the Elite card only promises what exists, and that the switches in gates.ts are the only way to add more.
import { describe, expect, it } from "vitest";
import { ADDONS_CONCIERGE_LIVE, ELITE_GATES } from "./gates";
import { ELITE_ITEMS, eliteCompareRows, eliteFeatures, type EliteGates } from "./elite";
import { addOnVisible } from "./addons";

const allOff = (): EliteGates => Object.fromEntries(Object.keys(ELITE_GATES).map((k) => [k, false])) as EliteGates;
const allOn = (): EliteGates => Object.fromEntries(Object.keys(ELITE_GATES).map((k) => [k, true])) as EliteGates;

describe("the Elite items", () => {
  it("there is exactly one item for each switch", () => {
    expect(ELITE_ITEMS.map((i) => i.gate).sort()).toEqual(Object.keys(ELITE_GATES).sort());
  });

  it("nothing is listed when every switch is off", () => {
    expect(eliteFeatures(allOff())).toEqual([]);
    expect(eliteCompareRows(allOff())).toEqual([]);
  });

  it("everything is listed, in the agreed order, when every switch is on", () => {
    expect(eliteFeatures(allOn())).toEqual([
      "Your home included in VendorHub's Facebook and Instagram promotion of homes for sale, with up to $400 of paid promotion",
      "A featured place on the VendorHub marketplace",
      "A launch check before you go live",
      "Higher placement in search results",
      "Lawyer handoff pack for your accepted offer",
      "Open home toolkit",
      "Weekly performance summary",
      "Priority support: we reply by the next business day",
    ]);
  });

  it("one item in the table per item on the card, and only Elite gets it", () => {
    const rows = eliteCompareRows(allOn());
    expect(rows.length).toBe(8);
    for (const r of rows) expect(r.packs).toEqual([false, false, true]);
  });
});

describe("what is switched on today", () => {
  it("only the launch check, higher placement and priority support", () => {
    expect(ELITE_GATES).toEqual({
      socialPromotion: false,
      featuredPlace: false,
      launchCheck: true,
      higherPlacement: true,
      lawyerHandoff: false,
      openHomeToolkit: false,
      weeklySummary: false,
      prioritySupport: true,
    });
    expect(eliteFeatures()).toEqual([
      "A launch check before you go live",
      "Higher placement in search results",
      "Priority support: we reply by the next business day",
    ]);
  });

  it("the Facebook and Instagram promotion stays off until the lawyer has answered", () => {
    expect(ELITE_GATES.socialPromotion).toBe(false);
  });
});

describe("the wording is safe", () => {
  const all = ELITE_ITEMS.flatMap((i) => [i.card, i.row]).join(" | ");

  it("says 'included in VendorHub's promotion', never that VendorHub markets or sells the home", () => {
    expect(all).toContain("included in VendorHub's Facebook and Instagram promotion of homes for sale");
    expect(all).not.toMatch(/market your property|we'll sell|we sell|find you buyers|negotiat|host your open home/i);
  });

  it("promises a reply by the next business day, not a flat 24 hours", () => {
    expect(all).toContain("we reply by the next business day");
    expect(all).not.toMatch(/24 hours|within 24/i);
  });

  it("promises the spend, never a result", () => {
    expect(all).not.toMatch(/viral|reach thousands|guaranteed|enquiries guaranteed/i);
  });

  it("does not use the dropped pack names, and does not mention TikTok", () => {
    expect(all).not.toMatch(/Done-For-You|Do-With-You|TikTok/i);
  });
});

describe("the add-ons", () => {
  it("open home hosting is never shown", () => {
    expect(addOnVisible("hosting", true)).toBe(false);
    expect(addOnVisible("hosting", false)).toBe(false);
  });

  it("the two concierge add-ons are hidden until the lawyer has answered, then shown", () => {
    expect(ADDONS_CONCIERGE_LIVE).toBe(false);
    expect(addOnVisible("listing")).toBe(false);
    expect(addOnVisible("social")).toBe(false);
    expect(addOnVisible("listing", true)).toBe(true);
    expect(addOnVisible("social", true)).toBe(true);
  });

  it("the photo bundle is always shown", () => {
    expect(addOnVisible("photos")).toBe(true);
    expect(addOnVisible("photos", false)).toBe(true);
  });
});
