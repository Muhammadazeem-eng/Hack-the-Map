import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { serviceTypeSeeds } from "@/data/service-types";
import { seedResources } from "./seed-data";
import { DEFAULT_SEED_FILE, parseSeedFile, replacedBuiltInNames, unknownServiceTypes } from "./seed-file";

const validResource = {
  ...seedResources[0],
  seedId: "test-1",
  sources: { websitePages: ["index"], printNumbers: [], excel2026: false, coordinateSource: "manual_approximate" },
};

describe("parseSeedFile", () => {
  it("accepts a valid file", () => {
    const file = parseSeedFile({ version: 1, generatedAt: "2026-11-28", description: "", resources: [validResource] });
    expect(file.resources).toHaveLength(1);
  });

  it("rejects something that is not a seed file", () => {
    expect(() => parseSeedFile({ resources: [] })).toThrow("Not a seed file");
    expect(() => parseSeedFile(null)).toThrow("Not a seed file");
  });

  it("names the resource that fails validation", () => {
    const broken = { ...validResource, name: "Broken place", district: "atlantis" };
    expect(() => parseSeedFile({ version: 1, resources: [broken] })).toThrow(/^Broken place: district/);
  });
});

describe("unknownServiceTypes", () => {
  it("lists each unknown type once, sorted", () => {
    const resources = [
      { ...validResource, services: [{ ...validResource.services[0], type: "zoo" }] },
      { ...validResource, services: [{ ...validResource.services[0], type: "zoo" }, { ...validResource.services[0], type: "bar" }] },
    ];
    expect(unknownServiceTypes(resources, ["shower"])).toEqual(["bar", "zoo"]);
  });

  it("returns nothing for the built-in seed data", () => {
    expect(unknownServiceTypes(seedResources, serviceTypeSeeds.map((t) => t.slug))).toEqual([]);
  });
});

// The shared file is not in git, so this only runs where someone has placed it.
const sharedFile = path.resolve(DEFAULT_SEED_FILE);
describe.skipIf(!existsSync(sharedFile))("shared seed file", () => {
  it("is valid and uses only known service types", () => {
    const file = parseSeedFile(JSON.parse(readFileSync(sharedFile, "utf8")));
    expect(unknownServiceTypes(file.resources, serviceTypeSeeds.map((t) => t.slug))).toEqual([]);
    const names = file.resources.map((r) => r.name);
    expect(new Set(names).size).toBe(names.length);
  });
});

describe("replacedBuiltInNames", () => {
  it("lists built-in names the file does not contain", () => {
    const a = { ...validResource, name: "A" };
    const b = { ...validResource, name: "B" };
    const c = { ...validResource, name: "C" };
    expect(replacedBuiltInNames([a, b], [b, c])).toEqual(["A"]);
  });

  it("lists nothing when the file contains every built-in name", () => {
    expect(replacedBuiltInNames(seedResources, seedResources)).toEqual([]);
  });
});
