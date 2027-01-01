import { describe, it, expect } from "vitest";
import { safeRedirect } from "../safe-redirect";
describe("commercial authentication redirects", () => {
  it.each(["/a/../auth/callback", "/a/%2e%2e/auth/callback", "/%2fexample.com", "/a%5cb", "/%00", "/%", "/auth#fragment"])("rejects %s", value => expect(safeRedirect(value, "/account", ["/auth"])).toBe("/account"));
  it("preserves seller destination", () => expect(safeRedirect("/account/listings/new?pack=pro", "/account")).toBe("/account/listings/new?pack=pro"));
});

