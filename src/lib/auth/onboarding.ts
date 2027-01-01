import { safeRedirect } from "../security/safe-redirect";
import type { PackId } from "../../components/pricing/packs";
export type Intent = "buy" | "sell" | "explore";
export function initialIntent(value: string | null, pack: PackId | null, next?: string | null): Intent {
  if (value === "buy" || value === "sell" || value === "explore") return value;
  if (pack || next?.startsWith("/account/listings")) return "sell";
  if (next?.startsWith("/buy") || next?.startsWith("/listings/")) return "buy";
  return "explore";
}
export function onboardingDestination(intent: Intent, pack: PackId | null, next?: string | null): string {
  const fallback = intent === "sell" ? "/account/listings/new" + (pack ? "?pack=" + pack : "") : intent === "buy" ? "/buy" : "/account";
  const candidate = safeRedirect(next, fallback, ["/signin", "/sign-in", "/auth", "/api", "/admin", "/moderation", "/verifications"]);
  if (candidate.includes("\\") || /%0[0-9a-f]|%1[0-9a-f]/i.test(candidate)) return fallback;
  const url = new URL(candidate, "https://vendorhub.invalid");
  if (url.origin !== "https://vendorhub.invalid" || safeRedirect(url.pathname, "__blocked__", ["/signin", "/sign-in", "/auth", "/api", "/admin", "/moderation", "/verifications"]) === "__blocked__") return fallback;
  if (url.pathname === "/account/listings/new") return intent === "sell" ? fallback : intent === "buy" ? "/buy" : "/account";
  return candidate === "/account" ? fallback : candidate;
}
export const signInHref = (destination: string) => "/signin?next=" + encodeURIComponent(destination);

