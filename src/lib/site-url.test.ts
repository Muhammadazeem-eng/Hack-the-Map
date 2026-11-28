import { describe, expect, it } from "vitest";
import { siteUrl } from "./site-url";

describe("siteUrl", () => {
  it("prefers SITE_URL and drops a trailing slash", () => {
    expect(siteUrl({ SITE_URL: "https://guia.example.org/", VERCEL_PROJECT_PRODUCTION_URL: "x.vercel.app" })).toBe("https://guia.example.org");
  });
  it("falls back to the Vercel production address", () => {
    expect(siteUrl({ VERCEL_PROJECT_PRODUCTION_URL: "hack-the-map.vercel.app" })).toBe("https://hack-the-map.vercel.app");
  });
  it("is null when nothing usable is set", () => {
    expect(siteUrl({})).toBeNull();
    expect(siteUrl({ SITE_URL: "not a url" })).toBeNull();
    expect(siteUrl({ SITE_URL: "javascript:alert(1)" })).toBeNull();
  });
});
