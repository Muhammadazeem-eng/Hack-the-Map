import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({ db: {} }));

const { clientAddress, rateLimitKey } = await import("./rate-limit");

describe("clientAddress", () => {
  it("takes the first address the platform forwarded", () => {
    expect(clientAddress(new Headers({ "x-forwarded-for": "203.0.113.7, 10.0.0.1" }))).toBe("203.0.113.7");
    expect(clientAddress(new Headers({ "x-real-ip": "203.0.113.9" }))).toBe("203.0.113.9");
    expect(clientAddress(new Headers())).toBe("unknown");
  });
});

describe("rateLimitKey", () => {
  it("never contains the address or email it was made from", () => {
    const key = rateLimitKey("signin-ip", "203.0.113.7", "a-secret-of-at-least-32-characters!!");
    expect(key.startsWith("signin-ip:")).toBe(true);
    expect(key).not.toContain("203.0.113.7");
    expect(rateLimitKey("signin-email", "Ana@Example.org", "s".repeat(32))).not.toContain("example");
  });

  it("is the same for the same input, and differs by scope, input and secret", () => {
    const secret = "s".repeat(32);
    expect(rateLimitKey("a", "x", secret)).toBe(rateLimitKey("a", " X ", secret));
    expect(rateLimitKey("a", "x", secret)).not.toBe(rateLimitKey("b", "x", secret));
    expect(rateLimitKey("a", "x", secret)).not.toBe(rateLimitKey("a", "y", secret));
    expect(rateLimitKey("a", "x", secret)).not.toBe(rateLimitKey("a", "x", "t".repeat(32)));
  });
});
