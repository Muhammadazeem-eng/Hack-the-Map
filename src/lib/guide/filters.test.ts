import { describe, expect, it } from "vitest";
import type { PublicResource } from "./public-resource";
import { districtCentre, filterGuide, filtersToQuery, hasFilters, numberGuide, parseFilters, parseView, printFilters, toggleDistrict, toggleNeed, toggleType, wantedTypes } from "./filters";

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
    expect(parseFilters({ types: "shower,food", districts: ["gracia", "sant-marti"] })).toMatchObject({
      types: ["shower", "food"],
      districts: ["gracia", "sant-marti"],
    });
  });

  it("returns empty filters when nothing is given", () => {
    expect(parseFilters({})).toEqual({ needs: [], types: [], districts: [], women: false, pets: false, open: false, only: [] });
    expect(hasFilters(parseFilters({}))).toBe(false);
  });

  it("ignores unknown values, blanks and repeats", () => {
    expect(parseFilters({ types: "shower,,nope,shower, food ", districts: "madrid,gracia,<script>", needs: "higiene,volar", women: "yes", only: "ok-slug,../etc" })).toMatchObject({
      types: ["shower", "food"],
      districts: ["gracia"],
      needs: ["higiene"],
      women: false,
      only: ["ok-slug"],
    });
  });
});

describe("filtersToQuery", () => {
  it("round-trips through parseFilters", () => {
    const filters = { types: ["shower", "luggage-storage"], districts: ["ciutat-vella" as const, "sant-marti" as const] };
    const query = filtersToQuery(filters);
    expect(query).toBe("?types=shower,luggage-storage&districts=ciutat-vella,sant-marti");
    expect(parseFilters(Object.fromEntries(new URLSearchParams(query)))).toMatchObject(filters);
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

// A resource with more detail, for the newer filters.
function detailed(name: string, services: Array<{ type: string; women?: boolean; pets?: "allowed" | "at_door" | "not_allowed"; hours?: Array<[number, string, string]> }>): PublicResource {
  const base = resource(name, "gracia", services.map((s) => s.type));
  base.services.forEach((service, index) => {
    service.womenSpecific = services[index].women ? "separate" : "none";
    service.petsPolicy = services[index].pets ?? "unknown";
    service.hours = (services[index].hours ?? []).map(([weekday, opens, closes]) => ({ weekday, opens, closes }));
  });
  return base;
}

describe("needs", () => {
  it("a need covers several service types", () => {
    expect(wantedTypes({ types: [], districts: [], needs: ["higiene"] }).sort()).toEqual(["clothing-laundry", "shower"]);
    expect(wantedTypes({ types: ["food"], districts: [], needs: ["guardar"] }).sort()).toEqual(["food", "luggage-storage", "mail-documents"]);
  });

  it("filters by need and round-trips through the address", () => {
    const list = [detailed("Ropero", [{ type: "clothing-laundry" }]), detailed("Comedor", [{ type: "food" }]), detailed("Duchas", [{ type: "shower" }])];
    const filters = toggleNeed({ types: [], districts: [] }, "higiene");
    expect(names(filterGuide(list, filters).matches)).toEqual(["Ropero", "Duchas"]);
    expect(filtersToQuery(filters)).toBe("?needs=higiene");
    expect(parseFilters({ needs: "higiene" }).needs).toEqual(["higiene"]);
    expect(toggleNeed(filters, "higiene").needs).toEqual([]);
  });
});

describe("conditions", () => {
  const list = [
    detailed("Con mujeres", [{ type: "shower", women: true, pets: "not_allowed" }]),
    detailed("Con animal", [{ type: "shower", pets: "allowed" }]),
    detailed("Animal en la puerta", [{ type: "food", pets: "at_door" }]),
    detailed("Mixto", [{ type: "food", women: true }, { type: "shower", pets: "allowed" }]),
  ];

  it("for women: only places with a women's service", () => {
    expect(names(filterGuide(list, { types: [], districts: [], women: true }).matches)).toEqual(["Con mujeres", "Mixto"]);
  });

  it("with a pet: inside or left at the door, never 'not allowed' or unknown", () => {
    expect(names(filterGuide(list, { types: [], districts: [], pets: true }).matches)).toEqual(["Con animal", "Animal en la puerta", "Mixto"]);
  });

  it("a condition must hold for the service being searched for", () => {
    // Mixto has a women's canteen, but its shower is not for women.
    expect(names(filterGuide(list, { types: [], districts: [], needs: ["higiene"], women: true }).matches)).toEqual(["Con mujeres"]);
  });

  it("open now: only places open at that moment, for the service wanted", () => {
    const places = [
      detailed("Abierto", [{ type: "shower", hours: [[3, "09:00", "13:00"]] }]),
      detailed("Cerrado", [{ type: "shower", hours: [[3, "15:00", "18:00"]] }]),
      detailed("Sin horario", [{ type: "shower" }]),
      detailed("Comedor abierto, ducha cerrada", [{ type: "food", hours: [[3, "09:00", "13:00"]] }, { type: "shower", hours: [[3, "15:00", "18:00"]] }]),
    ];
    const now = { weekday: 3, minutes: 10 * 60 };
    expect(names(filterGuide(places, { types: [], districts: [], open: true }, now).matches)).toEqual(["Abierto", "Comedor abierto, ducha cerrada"]);
    expect(names(filterGuide(places, { types: [], districts: [], needs: ["higiene"], open: true }, now).matches)).toEqual(["Abierto"]);
  });

  it("keeps Social Services whatever conditions are set", () => {
    const guide = filterGuide([...all, ...list], { types: [], districts: ["les-corts"], women: true, pets: true, open: true }, { weekday: 1, minutes: 0 });
    expect(names(guide.socialServices)).toEqual(["SIS", "Arrels"]);
    expect(guide.matches).toEqual([]);
  });
});

describe("only", () => {
  it("returns the chosen resources, for printing one, and still Social Services", () => {
    const guide = filterGuide(all, { types: [], districts: [], only: ["comedor raval"] });
    expect(names(guide.matches)).toEqual(["Comedor Raval"]);
    expect(names(guide.socialServices)).toEqual(["SIS", "Arrels"]);
  });
});

describe("printFilters", () => {
  it("drops open-now and sorts, so one selection is one file", () => {
    expect(printFilters({ types: ["shower", "food"], districts: ["sant-marti", "gracia"], needs: ["salud", "comer"], open: true, women: true })).toEqual({
      needs: ["comer", "salud"], types: ["food", "shower"], districts: ["gracia", "sant-marti"], women: true, pets: false, open: false, only: [],
    });
  });
});

describe("districtCentre", () => {
  it("is null when no district is selected", () => {
    expect(districtCentre([])).toBeNull();
  });
  it("is the district's own centre for one district", () => {
    expect(districtCentre(["ciutat-vella"])).toEqual({ lat: 41.3803, lng: 2.1774 });
  });
  it("is the mean of the centres for several districts", () => {
    const centre = districtCentre(["ciutat-vella", "eixample"]);
    expect(centre?.lat).toBeCloseTo((41.3803 + 41.3915) / 2, 6);
    expect(centre?.lng).toBeCloseTo((2.1774 + 2.1649) / 2, 6);
  });
});
