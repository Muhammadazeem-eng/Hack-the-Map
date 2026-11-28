import { describe, expect, it } from "vitest";
import type { PublicResource } from "./public-resource";
import { filterGuide, filtersToQuery, hasFilters, numberGuide, parseFilters, parseView, toggleDistrict, toggleType } from "./filters";

function resource(name: string, district: PublicResource["district"], types: string[]): PublicResource {
  return {
    id: name,
    slug: name.toLowerCase(),
    name,
    address: "c/ x, 1",
    postalCode: null,
    district,
    lat: 41.38,
    lng: 2.17,
    phone: null,
    email: null,
    website: null,
    howToGetThere: null,
    notes: null,
    lastReviewedAt: null,
    services: types.map((slug, index) => ({
      id: `${name}-${index}`,
      type: { slug, name: { es: slug }, icon: "x", alwaysVisible: slug === "social-services" },
      description: null,
      hours: [],
      hoursNote: null,
      accessConditions: null,
      requiresAppointment: false,
      appointmentInfo: null,
      womenSpecific: "none",
      womenInfo: null,
      petsPolicy: "unknown",
    })),
  };
}

const all = [
  resource("SIS", "ciutat-vella", ["social-services"]),
  resource("Arrels", "ciutat-vella", ["social-services", "shower"]),
  resource("Duchas Raval", "ciutat-vella", ["shower"]),
  resource("Duchas Poblenou", "sant-marti", ["shower", "food"]),
  resource("Duchas Gracia", "gracia", ["shower"]),
  resource("Comedor Raval", "ciutat-vella", ["food"]),
];
const names = (list: PublicResource[]) => list.map((r) => r.name);

describe("parseFilters", () => {
  it("reads comma lists and repeated values", () => {
    expect(parseFilters({ types: "shower,food", districts: ["gracia", "sant-marti"] })).toEqual({
      types: ["shower", "food"],
      districts: ["gracia", "sant-marti"],
    });
  });

  it("returns empty filters when nothing is given", () => {
    expect(parseFilters({})).toEqual({ types: [], districts: [] });
  });

  it("ignores unknown values, blanks and repeats", () => {
    expect(parseFilters({ types: "shower,,nope,shower, food ", districts: "madrid,gracia,<script>" })).toEqual({
      types: ["shower", "food"],
      districts: ["gracia"],
    });
  });
});

describe("filtersToQuery", () => {
  it("round-trips through parseFilters", () => {
    const filters = { types: ["shower", "luggage-storage"], districts: ["ciutat-vella" as const, "sant-marti" as const] };
    const query = filtersToQuery(filters);
    expect(query).toBe("?types=shower,luggage-storage&districts=ciutat-vella,sant-marti");
    expect(parseFilters(Object.fromEntries(new URLSearchParams(query)))).toEqual(filters);
  });

  it("is empty for no filters and carries extra values", () => {
    expect(filtersToQuery({ types: [], districts: [] })).toBe("");
    expect(filtersToQuery({ types: ["food"], districts: [] }, { view: "map", locale: undefined })).toBe("?types=food&view=map");
  });
});

describe("toggles", () => {
  it("add and remove a value", () => {
    const empty = { types: [], districts: [] };
    expect(toggleType(empty, "food").types).toEqual(["food"]);
    expect(toggleType({ ...empty, types: ["food", "shower"] }, "food").types).toEqual(["shower"]);
    expect(toggleDistrict(empty, "gracia").districts).toEqual(["gracia"]);
    expect(hasFilters(empty)).toBe(false);
    expect(hasFilters(toggleDistrict(empty, "gracia"))).toBe(true);
  });
});

describe("parseView", () => {
  it("defaults to the list", () => {
    expect(parseView({})).toBe("list");
    expect(parseView({ view: "map" })).toBe("map");
    expect(parseView({ view: "anything" })).toBe("list");
  });
});

describe("filterGuide", () => {
  it("shows everything when no filter is selected", () => {
    const guide = filterGuide(all, { types: [], districts: [] });
    expect(names(guide.socialServices)).toEqual(["SIS", "Arrels"]);
    expect(guide.matches).toHaveLength(4);
  });

  it("filters by service type", () => {
    expect(names(filterGuide(all, { types: ["food"], districts: [] }).matches)).toEqual(["Duchas Poblenou", "Comedor Raval"]);
  });

  it("filters by district", () => {
    expect(names(filterGuide(all, { types: [], districts: ["gracia"] }).matches)).toEqual(["Duchas Gracia"]);
  });

  it("combines service type and several districts, as in the brief's example", () => {
    const guide = filterGuide(all, { types: ["shower"], districts: ["ciutat-vella", "sant-marti"] });
    expect(names(guide.matches)).toEqual(["Duchas Raval", "Duchas Poblenou"]);
  });

  it("keeps Social Services visible with every filter combination", () => {
    const combos = [
      { types: [], districts: [] },
      { types: ["food"], districts: [] },
      { types: [], districts: ["gracia" as const] },
      { types: ["luggage-storage"], districts: ["nou-barris" as const] },
      { types: ["shower", "food"], districts: ["sant-andreu" as const, "les-corts" as const] },
    ];
    for (const filters of combos) {
      expect(names(filterGuide(all, filters).socialServices)).toEqual(["SIS", "Arrels"]);
    }
  });

  it("never lists a resource twice", () => {
    const guide = filterGuide(all, { types: ["shower"], districts: ["ciutat-vella"] });
    const listed = [...names(guide.socialServices), ...names(guide.matches)];
    expect(new Set(listed).size).toBe(listed.length);
  });
});

describe("numberGuide", () => {
  it("numbers Social Services first and continues through the matches", () => {
    const numbered = numberGuide(filterGuide(all, { types: ["food"], districts: [] }));
    expect(numbered.map((n) => `${n.number}:${n.kind}:${n.resource.name}`)).toEqual([
      "1:social:SIS",
      "2:social:Arrels",
      "3:match:Duchas Poblenou",
      "4:match:Comedor Raval",
    ]);
  });
});
