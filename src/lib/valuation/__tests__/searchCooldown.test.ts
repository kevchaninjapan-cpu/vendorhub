import { describe, expect, it } from "vitest";
import { DEFAULT_RETRY_SECONDS, parseRetryAfterSeconds, searchPausedMessage } from "../searchCooldown";

describe("parseRetryAfterSeconds", () => {
  it("uses the fallback when the header is missing or empty", () => {
    expect(parseRetryAfterSeconds(null)).toBe(DEFAULT_RETRY_SECONDS);
    expect(parseRetryAfterSeconds(undefined)).toBe(DEFAULT_RETRY_SECONDS);
    expect(parseRetryAfterSeconds("")).toBe(DEFAULT_RETRY_SECONDS);
    expect(parseRetryAfterSeconds("   ")).toBe(DEFAULT_RETRY_SECONDS);
  });

  it("uses the fallback when the header is not a positive number", () => {
    expect(parseRetryAfterSeconds("soon")).toBe(DEFAULT_RETRY_SECONDS);
    expect(parseRetryAfterSeconds("Wed, 21 Oct 2026 07:28:00 GMT")).toBe(DEFAULT_RETRY_SECONDS);
    expect(parseRetryAfterSeconds("0")).toBe(DEFAULT_RETRY_SECONDS);
    expect(parseRetryAfterSeconds("-30")).toBe(DEFAULT_RETRY_SECONDS);
  });

  it("reads a normal number of seconds", () => {
    expect(parseRetryAfterSeconds("300")).toBe(300);
    expect(parseRetryAfterSeconds("90")).toBe(90);
  });

  it("rounds up and keeps the wait between 5 seconds and 1 hour", () => {
    expect(parseRetryAfterSeconds("1")).toBe(5);
    expect(parseRetryAfterSeconds("12.2")).toBe(13);
    expect(parseRetryAfterSeconds("86400")).toBe(3600);
  });
});

describe("searchPausedMessage", () => {
  it("says minutes in plain language", () => {
    expect(searchPausedMessage(300)).toBe("Too many address searches. Please try again in about 5 minutes.");
  });

  it("uses the singular for one minute and never says 0 minutes", () => {
    expect(searchPausedMessage(60)).toBe("Too many address searches. Please try again in about 1 minute.");
    expect(searchPausedMessage(5)).toBe("Too many address searches. Please try again in about 1 minute.");
  });
});
