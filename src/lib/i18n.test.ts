import { describe, expect, it } from "vitest";
import ca from "@/i18n/ca.json";
import en from "@/i18n/en.json";
import es from "@/i18n/es.json";
import { format, isLocale, pick } from "./i18n";

function keysOf(value: unknown, prefix = ""): string[] {
  if (typeof value !== "object" || value === null) return [prefix];
  return Object.entries(value).flatMap(([key, child]) =>
    keysOf(child, prefix ? `${prefix}.${key}` : key),
  );
}

describe("pick", () => {
  it("returns the requested language when it exists", () => {
    expect(pick({ es: "Duchas", ca: "Dutxes", en: "Showers" }, "ca")).toBe("Dutxes");
  });

  it("falls back to Spanish when the translation is missing", () => {
    expect(pick({ es: "Duchas" }, "en")).toBe("Duchas");
  });

  it("falls back to Spanish when the translation is blank", () => {
    expect(pick({ es: "Duchas", en: "  " }, "en")).toBe("Duchas");
  });

  it("returns an empty string for a missing value", () => {
    expect(pick(null, "es")).toBe("");
    expect(pick(undefined, "en")).toBe("");
  });
});

describe("format", () => {
  it("replaces placeholders and leaves unknown ones", () => {
    expect(format("{count} recursos", { count: 3 })).toBe("3 recursos");
    expect(format("Hola, {name}", {})).toBe("Hola, {name}");
  });
});

describe("isLocale", () => {
  it("accepts supported locales only", () => {
    expect(isLocale("ca")).toBe(true);
    expect(isLocale("fr")).toBe(false);
  });
});

describe("dictionaries", () => {
  it("have the same keys in every language", () => {
    const expected = keysOf(es).sort();
    expect(keysOf(ca).sort()).toEqual(expected);
    expect(keysOf(en).sort()).toEqual(expected);
  });
});
