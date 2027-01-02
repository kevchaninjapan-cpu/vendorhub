// src/lib/brand/gates.ts
// Switches for claims about something that is built but not yet switched on.
// Each one starts off, so the site only says what works today.

/**
 * Pillar 3 on the home page promises a separate contact address for each place a seller advertises.
 * That needs email (Resend) and the property addresses to be on and tested.
 * Switch this to true only then. Until then the pillar describes what works today.
 * Brand reference document, version 5: pillar 3 is marked "Publish at launch".
 */
export const CHANNEL_ADDRESSES_LIVE = false;

/**
 * What the Elite card and the Compare all features table show. An item appears only when its switch is on.
 * Brand reference document, version 5, section 9. Each switch starts off unless the item already exists.
 */
export const ELITE_GATES = {
  /** Waits for the lawyer (VH-043 questions 1 to 3). Do not switch on before they are answered. */
  socialPromotion: false,
  /** Not built yet: a featured slot on the home page and at the top of the marketplace. */
  featuredPlace: false,
  /** A process, not software: a team member checks the listing and information pack. Needs staff. */
  launchCheck: true,
  /** Built: Elite listings rank higher in search results. */
  higherPlacement: true,
  /** Not built yet. */
  lawyerHandoff: false,
  /** Not built yet. */
  openHomeToolkit: false,
  /** Needs email (Resend) and is not built yet. */
  weeklySummary: false,
  /** A process: a reply by the next business day. Needs staff. */
  prioritySupport: true,
} as const;

/** The two concierge add-ons (listing and social media advertising) wait for the lawyer (VH-043 question 6). */
export const ADDONS_CONCIERGE_LIVE = false;
