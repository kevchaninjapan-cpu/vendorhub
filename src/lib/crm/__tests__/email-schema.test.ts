import { describe, it, expect } from "vitest";
import { PLACEHOLDER, templateText } from "../email-schema";

describe("follow-up email templates", () => {
  it("spots [square bracket] placeholders", () => {
    expect(PLACEHOLDER.test("The new price is [new price].")).toBe(true);
    expect(PLACEHOLDER.test("The new price is $850,000.")).toBe(false);
  });

  it("price and open home templates need filling in", () => {
    expect(PLACEHOLDER.test(templateText("price_update", "Jo", "12 Test St").body)).toBe(true);
    expect(PLACEHOLDER.test(templateText("new_open_home", "Jo", "12 Test St").body)).toBe(true);
  });

  it("the after-viewing template is ready to send", () => {
    const t = templateText("after_viewing", "Jo", "12 Test St");
    expect(PLACEHOLDER.test(t.subject) || PLACEHOLDER.test(t.body)).toBe(false);
    expect(t.body.startsWith("Hi Jo,")).toBe(true);
  });
});