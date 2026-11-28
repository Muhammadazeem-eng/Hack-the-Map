import { describe, expect, it } from "vitest";
import { filterResources, fold, parseListFilter, resourceState, summarise, type ListedResource } from "./resource-list";

const now = new Date("2026-11-28T12:00:00Z");
const item = (name: string, over: Partial<ListedResource> = {}): ListedResource => ({
  id: name,
  name,
  address: "c/ Riereta, 24",
  districtName: "Ciutat Vella",
  isActive: true,
  lastReviewedAt: new Date("2026-10-01T12:00:00Z"),
  serviceNames: ["Duchas"],
  openRevisions: 0,
  ...over,
});

const list = [
  item("Centre Obert", { serviceNames: ["Duchas", "Consigna"] }),
  item("Comedor Gràcia", { districtName: "Gràcia", address: "c/ Gran, 1", serviceNames: ["Comida"], lastReviewedAt: new Date("2025-09-01T12:00:00Z") }),
  item("Albergue", { isActive: false, serviceNames: ["Dormir"] }),
  item("Ropero", { openRevisions: 2, lastReviewedAt: null }),
];
const names = (items: ListedResource[]) => items.map((entry) => entry.name);

describe("resourceState", () => {
  it("picks the state that most needs attention", () => {
    expect(list.map((entry) => resourceState(entry, now))).toEqual(["published", "expired", "inactive", "pending"]);
  });
});

describe("summarise", () => {
  it("counts what the tiles show", () => {
    expect(summarise(list, now)).toEqual({ published: 3, services: 4, pending: 1, expired: 2, inactive: 1 });
  });
});

describe("filterResources", () => {
  it("puts what needs attention first", () => {
    expect(names(filterResources(list, "", "all", now))).toEqual(["Ropero", "Comedor Gràcia", "Centre Obert", "Albergue"]);
  });
  it("filters by state", () => {
    expect(names(filterResources(list, "", "inactive", now))).toEqual(["Albergue"]);
    expect(names(filterResources(list, "", "pending", now))).toEqual(["Ropero"]);
    expect(names(filterResources(list, "", "expired", now))).toEqual(["Ropero", "Comedor Gràcia"]);
    expect(names(filterResources(list, "", "published", now))).toEqual(["Ropero", "Comedor Gràcia", "Centre Obert"]);
  });
  it("searches name, address, district and services, ignoring accents and case", () => {
    expect(names(filterResources(list, "gracia", "all", now))).toEqual(["Comedor Gràcia"]);
    expect(names(filterResources(list, "CONSIGNA", "all", now))).toEqual(["Centre Obert"]);
    expect(names(filterResources(list, "riereta duchas", "all", now))).toEqual(["Ropero", "Centre Obert"]);
    expect(filterResources(list, "nada de esto", "all", now)).toEqual([]);
  });
  it("treats search text as text", () => {
    expect(filterResources(list, ".*", "all", now)).toEqual([]);
    expect(filterResources(list, "%' or 1=1 --", "all", now)).toEqual([]);
  });
});

describe("helpers", () => {
  it("fold removes accents", () => {
    expect(fold("  Sarrià-Sant Gervasi ")).toBe("sarria-sant gervasi");
  });
  it("parseListFilter falls back to all", () => {
    expect(parseListFilter("expired")).toBe("expired");
    expect(parseListFilter("drop table")).toBe("all");
    expect(parseListFilter(["inactive"])).toBe("all");
    expect(parseListFilter(undefined)).toBe("all");
  });
});
