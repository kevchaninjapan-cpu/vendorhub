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
