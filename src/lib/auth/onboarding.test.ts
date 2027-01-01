import { describe, expect, it } from "vitest";
import { initialIntent, onboardingDestination, signInHref } from "./onboarding";
describe("registration journeys", () => {
 it("infers selling from a package", () => expect(initialIntent(null, "pro")).toBe("sell"));
 it("honours buyer choice", () => expect(initialIntent("buy", "pro")).toBe("buy"));
 it("routes buyers without a package", () => expect(onboardingDestination("buy", null)).toBe("/buy"));
 it("preserves seller package", () => expect(onboardingDestination("sell", "pro")).toBe("/account/listings/new?pack=pro"));
 it("permits choosing later", () => expect(onboardingDestination("sell", null)).toBe("/account/listings/new"));
 it("preserves a property destination", () => expect(onboardingDestination("buy", null, "/listings/auckland/ellerslie/example")).toBe("/listings/auckland/ellerslie/example"));
 it("rejects external and auth redirects", () => { for (const next of ["//evil.example", "https://evil.example", "/auth/callback", "/api/test"]) expect(onboardingDestination("buy", null, next)).toBe("/buy"); });
 it("encodes sign-in return path", () => expect(signInHref("/account/listings/new?pack=pro")).toBe("/signin?next=%2Faccount%2Flistings%2Fnew%3Fpack%3Dpro"));
});

