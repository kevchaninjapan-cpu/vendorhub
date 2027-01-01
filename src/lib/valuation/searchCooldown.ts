// src/lib/valuation/searchCooldown.ts
// Small helpers for the address search boxes when the server says "too many searches" (HTTP 429).
// Pure functions, no browser or server code, so they are easy to test.

export const DEFAULT_RETRY_SECONDS = 300;
const MIN_RETRY_SECONDS = 5;
const MAX_RETRY_SECONDS = 3600;

/**
 * Reads the Retry-After header (a number of seconds) and keeps it between 5 seconds and 1 hour.
 * Anything missing or unreadable (including a date instead of a number) uses the fallback.
 */
export function parseRetryAfterSeconds(
  value: string | null | undefined,
  fallback: number = DEFAULT_RETRY_SECONDS,
): number {
  if (value === null || value === undefined) return fallback;
  const text = value.trim();
  if (text === "") return fallback;
  const n = Number(text);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  return Math.min(MAX_RETRY_SECONDS, Math.max(MIN_RETRY_SECONDS, Math.ceil(n)));
}

/** Plain-language message shown under the address box while searching is paused. */
export function searchPausedMessage(seconds: number): string {
  const minutes = Math.max(1, Math.ceil(seconds / 60));
  const unit = minutes === 1 ? "minute" : "minutes";
  return `Too many address searches. Please try again in about ${minutes} ${unit}.`;
}
