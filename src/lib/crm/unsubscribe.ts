import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

// Signed unsubscribe links. The signature stops anyone unsubscribing
// someone else by guessing ids.

const UUID = /^[0-9a-f-]{36}$/i;

function secret(): string {
  const s = process.env.UNSUBSCRIBE_SECRET || process.env.CRON_SECRET;
  if (!s || s.length < 16) throw new Error("UNSUBSCRIBE_SECRET is not set");
  return s;
}

const site = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "https://vendorhub.co.nz").replace(/\/$/, "");

export function unsubscribeToken(listingId: string, buyerId: string): string {
  return createHmac("sha256", secret()).update(`unsub:${listingId}:${buyerId}`).digest("base64url").slice(0, 32);
}

export function verifyUnsubscribe(listingId: string, buyerId: string, token: string): boolean {
  if (!UUID.test(listingId) || !UUID.test(buyerId) || typeof token !== "string") return false;
  const expected = unsubscribeToken(listingId, buyerId);
  if (expected.length !== token.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}

function query(listingId: string, buyerId: string): string {
  return `l=${listingId}&b=${buyerId}&t=${unsubscribeToken(listingId, buyerId)}`;
}

// The page a person lands on from the link in the email.
export function unsubscribeUrl(listingId: string, buyerId: string): string {
  return `${site()}/unsubscribe?${query(listingId, buyerId)}`;
}

// The address mail apps call for their one-click Unsubscribe button.
export function oneClickUnsubscribeUrl(listingId: string, buyerId: string): string {
  return `${site()}/api/unsubscribe?${query(listingId, buyerId)}`;
}