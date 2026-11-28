import { describe, expect, it } from "vitest";
import { slugify, uniqueSlug } from "./slug";

describe("slugify", () => {
  it("removes accents, punctuation and extra dashes", () => {
    expect(slugify("Àmbit Prevenció")).toBe("ambit-prevencio");
    expect(slugify("Comedor social de Paral·lel (97B)")).toBe("comedor-social-de-parallel-97b");
    expect(slugify("  SIS - Servicio de Inserción Social ")).toBe("sis-servicio-de-insercion-social");
  });

  it("never returns an empty slug", () => {
    expect(slugify("···")).toBe("recurso");
  });
});

describe("uniqueSlug", () => {
  it("adds the first free number when the slug is taken", () => {
    expect(uniqueSlug("arrels", new Set())).toBe("arrels");
    expect(uniqueSlug("arrels", new Set(["arrels", "arrels-2"]))).toBe("arrels-3");
  });
});
