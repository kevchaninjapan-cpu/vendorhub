// src/components/pricing/packs.ts
// One place for pack names, prices and features, used by the pricing page and the savings calculator.

export type PackId = "starter" | "pro" | "elite";

export type Pack = {
  id: PackId;
  name: string;
  tag: string;
  upfront: number;
  monthly: number;
  summary: string;
  /** How much VendorHub does for you, from 1 (light) to 3 (full service) */
  help: 1 | 2 | 3;
  helpLabel: string;
  includesFrom?: string;
  features: string[];
  featured?: boolean;
};

export const PACKS: Pack[] = [
  {
    id: "starter",
    name: "Starter",
    tag: "Do it yourself",
    upfront: 499,
    monthly: 49,
    summary: "For confident sellers who want the tools and will run the sale themselves.",
    help: 1,
    helpLabel: "Light",
    features: [
      "Listing toolkit",
      "A–Z private sale checklist",
      "Shared inbox for every enquiry",
      "Buyer tracking and automated follow-ups",
      "Your own property website",
      "Open home scheduler",
      "Marketing essentials",
      "Self-serve help centre",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    tag: "Do it with you",
    upfront: 1490,
    monthly: 129,
    summary: "For sellers who want more reach and a hand with the heavy lifting.",
    help: 2,
    helpLabel: "Hands-on",
    includesFrom: "Everything in Starter, plus:",
    features: [
      "Full automation",
      "Buyer lead pipeline",
      "Professionally designed marketing material",
      "Floor plan import",
      "Paid social media advertising",
      "Wider listing distribution",
      "Open home integration",
    ],
    featured: true,
  },
  {
    id: "elite",
    name: "Elite",
    tag: "Done for you",
    upfront: 3490,
    monthly: 199,
    summary: "For sellers who want it handled end to end, with priority help.",
    help: 3,
    helpLabel: "Full service",
    includesFrom: "Everything in Pro, plus:",
    features: [
      "Advanced listing distribution",
      "Offer management",
      "Handover to your lawyer",
      "Contract-ready document bundle",
      "Priority support",
    ],
  },
];

/** Rows for the "Compare all features" table. true = included. Built only from the pack lists above. */
export const COMPARE_GROUPS: { title: string; rows: { label: string; packs: [boolean, boolean, boolean] }[] }[] = [
  {
    title: "Selling tools",
    rows: [
      { label: "Listing toolkit", packs: [true, true, true] },
      { label: "A–Z private sale checklist", packs: [true, true, true] },
      { label: "Your own property website", packs: [true, true, true] },
      { label: "Open home scheduler", packs: [true, true, true] },
      { label: "Shared inbox for every enquiry", packs: [true, true, true] },
      { label: "Buyer tracking and automated follow-ups", packs: [true, true, true] },
      { label: "Full automation", packs: [false, true, true] },
      { label: "Buyer lead pipeline", packs: [false, true, true] },
      { label: "Open home integration", packs: [false, true, true] },
    ],
  },
  {
    title: "Marketing",
    rows: [
      { label: "Marketing essentials", packs: [true, true, true] },
      { label: "Professionally designed marketing material", packs: [false, true, true] },
      { label: "Floor plan import", packs: [false, true, true] },
      { label: "Paid social media advertising", packs: [false, true, true] },
      { label: "Wider listing distribution", packs: [false, true, true] },
      { label: "Advanced listing distribution", packs: [false, false, true] },
    ],
  },
  {
    title: "Offers and support",
    rows: [
      { label: "Self-serve help centre", packs: [true, true, true] },
      { label: "Offer management", packs: [false, false, true] },
      { label: "Handover to your lawyer", packs: [false, false, true] },
      { label: "Contract-ready document bundle", packs: [false, false, true] },
      { label: "Priority support", packs: [false, false, true] },
    ],
  },
];

export const nzd = (n: number) => "$" + Math.round(n).toLocaleString("en-NZ");

/** Upfront fee plus the monthly fee for the number of months listed */
export const packTotal = (p: Pack, months: number) => p.upfront + p.monthly * months;

/** Agent commission as a simple percentage of the sale price */
export const agentFee = (price: number, ratePct: number) => (price * ratePct) / 100;
