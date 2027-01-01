import { beforeEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));
vi.mock("@/lib/supabase/admin", () => ({ supabaseAdmin: { rpc } }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ getAll: () => [] }),
  headers: async () => ({
    get: (name: string) => (name.toLowerCase() === "x-forwarded-for" ? "203.0.113.5" : null),
  }),
}));

import { RATE_RULES, rateLimitResponse } from "../rate-limit";

describe("address search limits", () => {
  beforeEach(() => {
    rpc.mockReset();
  });

  it("allows 180 anonymous address searches an hour and 600 for signed-in visitors", () => {
    expect(RATE_RULES["valuation-search"].anon).toBe(180);
    expect(RATE_RULES["valuation-search"].user).toBe(600);
    expect(RATE_RULES["valuation-search"].windowSeconds).toBe(3600);
  });

  it("leaves the free estimate limits as they were", () => {
    expect(RATE_RULES["valuation-estimate"].anon).toBe(5);
    expect(RATE_RULES["valuation-lookup"].anon).toBe(5);
    expect(RATE_RULES["valuation-estimate"].windowSeconds).toBe(86400);
  });

  it("asks the database for the new limit", async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    const result = await rateLimitResponse("valuation-search");
    expect(result).toBeNull();
    expect(rpc).toHaveBeenCalledTimes(1);
    expect(rpc.mock.calls[0][1]).toMatchObject({ p_bucket: "valuation-search", p_limit: 180 });
  });

  it("returns a 429 with a Retry-After header when the limit is reached", async () => {
    rpc.mockResolvedValue({ data: false, error: null });
    const result = await rateLimitResponse("valuation-search");
    expect(result).not.toBeNull();
    expect(result?.status).toBe(429);
    expect(result?.headers.get("Retry-After")).toBe("300");
    const body = await result?.json();
    expect(typeof body.error).toBe("string");
    expect(body.error.length).toBeGreaterThan(0);
  });

  it("still lets people through if the counter cannot be reached", async () => {
    rpc.mockResolvedValue({ data: null, error: { message: "down" } });
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const result = await rateLimitResponse("valuation-search");
    expect(result).toBeNull();
    spy.mockRestore();
  });
});
