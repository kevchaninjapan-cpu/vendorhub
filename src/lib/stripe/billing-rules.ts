// src/lib/stripe/billing-rules.ts
// Small, plain rules used by the Stripe code. They have no Stripe or database
// imports, so they are quick to test.

/** True for live Stripe keys (secret or restricted). */
export function isLiveKey(key: string | null | undefined): boolean {
  return /^(sk|rk)_live_/.test(key ?? "");
}

/** Live payments stay switched off until ALLOW_LIVE_PAYMENTS is exactly "true". */
export function assertPaymentsAllowed(key: string, allowLive: string | undefined): void {
  if (isLiveKey(key) && allowLive !== "true") {
    throw new Error(
      "Live Stripe payments are switched off. Use a test key (sk_test_...), or set ALLOW_LIVE_PAYMENTS=true when you are ready to launch.",
    );
  }
}

export type StopReason = "sold" | "withdrawn";

/** Why a listing's monthly fee should stop, based on the listing status. */
export function stopReasonFor(status: string | null | undefined): StopReason | null {
  if (status === "sold") return "sold";
  if (status === "withdrawn") return "withdrawn";
  return null;
}

/** Stripe amounts are in cents. Returns dollars, or null if there is no usable amount. */
export function amountFromCents(cents: number | null | undefined): number | null {
  if (typeof cents !== "number" || !Number.isFinite(cents) || cents <= 0) return null;
  return Math.round(cents) / 100;
}

/** Wording for the billing page. Never guesses an amount that was not recorded. */
export function monthlyFeeText(amount: number | null | undefined): string {
  if (typeof amount !== "number" || !Number.isFinite(amount) || amount <= 0) {
    return "monthly fee until sold (the amount is on your invoices)";
  }
  const dollars = Number.isInteger(amount)
    ? amount.toLocaleString("en-NZ")
    : amount.toLocaleString("en-NZ", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  return `$${dollars} a month until sold`;
}

/** True when Stripe says the thing we asked for does not exist (for example a deleted subscription). */
export function isMissingResource(e: unknown): boolean {
  const err = e as { code?: unknown; statusCode?: unknown } | null;
  return err?.code === "resource_missing" || err?.statusCode === 404;
}
