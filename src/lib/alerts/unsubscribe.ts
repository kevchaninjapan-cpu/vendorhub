import "server-only";
import { createHmac, timingSafeEqual } from "crypto";

// Signed links for pausing one alert from its email. The signature stops
// anyone pausing someone else's alert by guessing its id.

const UUID = /^[0-9a-f-]{36}$/i;

function secret(): string {
  const s = process.env.UNSUBSCRIBE_SECRET || process.env.CRON_SECRET;
  if (!s || s.length < 16) throw new Error("UNSUBSCRIBE_SECRET is not set");
  return s;
}

const site = () => (process.env.NEXT_PUBLIC_SITE_URL ?? "https://vendorhub.co.nz").replace(/\/$/, "");

export function alertToken(alertId: string): string {
  return createHmac("sha256", secret()).update(`alert:${alertId}`).digest("base64url").slice(0, 32);
}

export function verifyAlertUnsubscribe(alertId: string, token: string): boolean {
  if (!UUID.test(alertId) || typeof token !== "string") return false;
  const expected = alertToken(alertId);
  if (expected.length !== token.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}

const query = (alertId: string) => `a=${alertId}&t=${alertToken(alertId)}`;

/** The page a buyer lands on from the link in the email. */
export function alertUnsubscribeUrl(alertId: string): string {
  return `${site()}/unsubscribe/alerts?${query(alertId)}`;
}

/** The address mail apps call for their one-click Unsubscribe button. */
export function alertOneClickUrl(alertId: string): string {
  return `${site()}/api/alerts/unsubscribe?${query(alertId)}`;
}
