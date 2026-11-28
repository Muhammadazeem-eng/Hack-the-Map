import { describe, expect, it } from "vitest";
import { serviceTypeSeeds } from "@/data/service-types";
import { resourceInputSchema } from "@/lib/validation/resource";
import { seedResources } from "./seed-data";

const typeSlugs = new Set(serviceTypeSeeds.map((type) => type.slug));

describe("seed data", () => {
  it("has exactly one service type that is always visible", () => {
    expect(serviceTypeSeeds.filter((type) => type.alwaysVisible).map((type) => type.slug)).toEqual([
      "social-services",
    ]);
  });

  it("has unique service type slugs", () => {
    expect(typeSlugs.size).toBe(serviceTypeSeeds.length);
  });

  it.each(seedResources.map((resource) => [resource.name, resource] as const))(
    "%s is a valid resource",
    (_name, resource) => {
      const result = resourceInputSchema.safeParse(resource);
      expect(result.success ? [] : result.error.issues).toEqual([]);
      for (const service of resource.services) {
        expect(typeSlugs.has(service.type)).toBe(true);
      }
    },
  );

  it("has unique resource names", () => {
    const names = seedResources.map((resource) => resource.name);
    expect(new Set(names).size).toBe(names.length);
  });

  it("includes Social Services resources", () => {
    const social = seedResources.filter((r) => r.services.some((s) => s.type === "social-services"));
    expect(social.length).toBeGreaterThanOrEqual(2);
  });
});
