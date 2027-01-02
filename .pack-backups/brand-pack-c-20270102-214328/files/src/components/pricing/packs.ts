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
  /** How much VendorHub does for you, from 1 (light) to 3 (additional support) */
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
    tag: "Sell with confidence",
    upfront: 499,
    monthly: 49,
    summary: "For confident sellers who want the tools and will run the sale themselves.",
    help: 1,
    helpLabel: "Light",
    features: [
      "Listing toolkit",
      "A–Z private sale checklist",
      "VendorHub enquiry inbox",
      "Buyer contacts, interest levels and recommended next steps",
      "Your own property website",
      "Open home scheduler",
      "Marketing essentials",
      "Self-serve help centre",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    tag: "Sell smarter",
    upfront: 1490,
    monthly: 129,
    summary: "For sellers who want more guidance, reminders and marketing tools.",
    help: 2,
    helpLabel: "Hands-on",
    includesFrom: "Everything in Starter, plus:",
    features: [
      "Follow-up tasks and reminders for you",
      "Buyer lead pipeline",
      "Professionally designed marketing material",
      "Floor plan import",
      "Social media advertising tools (ad spend extra)",
      "Open home integration",
    ],
    featured: true,
  },
  {
    id: "elite",
    name: "Elite",
    tag: "Premium selling support",
    upfront: 3490,
    monthly: 199,
    summary: "For sellers seeking additional administrative support while retaining control of their sale.",
    help: 3,
    helpLabel: "Additional support",
    includesFrom: "Everything in Pro, plus:",
    features: [
      "Seller-managed offer tools",
      "Document handover to your lawyer",
      "Document organisation tools",
      "Priority support",
    ],
  },
];

/** Rows for the "Compare all features" table. true = included. Built only from the pack lists above. */
export const COMPARE_GROUPS: { title: string; rows: { label: string; packs: [boolean, boolean, boolean] }[] }[] = [
  {
    title: "Property marketplace and sales tools",
    rows: [
      { label: "Listing toolkit", packs: [true, true, true] },
      { label: "A–Z private sale checklist", packs: [true, true, true] },
      { label: "Your own property website", packs: [true, true, true] },
      { label: "Open home scheduler", packs: [true, true, true] },
      { label: "VendorHub enquiry inbox", packs: [true, true, true] },
      { label: "Buyer contacts, interest levels and recommended next steps", packs: [true, true, true] },
      { label: "Follow-up tasks and reminders for you", packs: [false, true, true] },
      { label: "Buyer lead pipeline", packs: [false, true, true] },
      { label: "Open home integration", packs: [false, true, true] },
    ],
  },
  {
    title: "Marketing services",
    rows: [
      { label: "Marketing essentials", packs: [true, true, true] },
      { label: "Professionally designed marketing material", packs: [false, true, true] },
      { label: "Floor plan import", packs: [false, true, true] },
      { label: "Social media advertising tools (ad spend extra)", packs: [false, true, true] },
    ],
  },
  {
    title: "Property sales CRM and support",
    rows: [
      { label: "Self-serve help centre", packs: [true, true, true] },
      { label: "Seller-managed offer tools", packs: [false, false, true] },
      { label: "Document handover to your lawyer", packs: [false, false, true] },
      { label: "Document organisation tools", packs: [false, false, true] },
      { label: "Priority support", packs: [false, false, true] },
    ],
  },
];

export const nzd = (n: number) => "$" + Math.round(n).toLocaleString("en-NZ");

/** Upfront fee plus the monthly fee for the number of months listed */
export const packTotal = (p: Pack, months: number) => p.upfront + p.monthly * months;

/** Agent commission as a simple percentage of the sale price */
export const agentFee = (price: number, ratePct: number) => (price * ratePct) / 100;
