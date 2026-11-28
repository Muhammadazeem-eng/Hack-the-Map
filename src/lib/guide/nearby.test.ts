import { describe, expect, it } from "vitest";
import { arrangeNearby, distanceKm, formatDistance, parseRadius, radiusToField } from "./nearby";

type Item = { id: string; kind: "social" | "match"; number: number; at: { lat: number; lng: number } | null };

// Plaça de Catalunya, and points roughly due north of it.
const here = { lat: 41.387, lng: 2.17 };
const north = (km: number) => ({ lat: here.lat + km / 111.2, lng: here.lng });

const items: Item[] = [
  { id: "sis", kind: "social", number: 1, at: north(4) },
  { id: "arrels", kind: "social", number: 2, at: north(0.5) },
  { id: "far", kind: "match", number: 3, at: north(3) },
  { id: "near", kind: "match", number: 4, at: north(0.3) },
  { id: "mid", kind: "match", number: 5, at: north(1.5) },
  { id: "nowhere", kind: "match", number: 6, at: null },
];
const arrange = (radius: number | null) => arrangeNearby(items, (item) => item.at, here, radius);

describe("distanceKm", () => {
  it("measures about 1 km for 1/111.2 degree of latitude", () => {
    expect(distanceKm(here, north(1))).toBeCloseTo(1, 2);
  });

  it("is zero to the same point", () => {
    expect(distanceKm(here, here)).toBe(0);
  });
});

describe("arrangeNearby", () => {
  it("puts Social Services first, nearest first, and keeps them however far", () => {
    const result = arrange(1);
    expect(result.filter((item) => item.kind === "social").map((item) => item.id)).toEqual(["arrels", "sis"]);
  });

  it("keeps Social Services with every radius", () => {
    for (const radius of [1, 2, 5, null]) {
      expect(arrange(radius).filter((item) => item.kind === "social")).toHaveLength(2);
    }
  });

  it("leaves out places beyond the radius and orders the rest nearest first", () => {
    expect(arrange(2).map((item) => item.id)).toEqual(["arrels", "sis", "near", "mid"]);
  });

  it("keeps every place with any distance, and places without coordinates last", () => {
    expect(arrange(null).map((item) => item.id)).toEqual(["arrels", "sis", "near", "mid", "far", "nowhere"]);
  });

  it("leaves out places without coordinates when a radius applies", () => {
    expect(arrange(5).some((item) => item.id === "nowhere")).toBe(false);
  });

  it("renumbers from 1 in the new order, so the list, the map and the PDF agree", () => {
    expect(arrange(2).map((item) => item.number)).toEqual([1, 2, 3, 4]);
  });

  it("gives each place its distance", () => {
    const near = arrange(2).find((item) => item.id === "near");
    expect(near?.distanceKm).toBeCloseTo(0.3, 2);
    expect(arrange(null).find((item) => item.id === "nowhere")?.distanceKm).toBeNull();
  });

  it("gives the map the same numbers as the list, although the map has no places without coordinates", () => {
    const list = arrange(null);
    const map = arrangeNearby(
      items.filter((item) => item.at !== null),
      (item) => item.at,
      here,
      null,
    );
    for (const point of map) {
      expect(point.number).toBe(list.find((item) => item.id === point.id)?.number);
    }
  });
});

describe("parseRadius", () => {
  it("reads the offered choices", () => {
    expect(parseRadius("1")).toBe(1);
    expect(parseRadius("5")).toBe(5);
    expect(parseRadius("all")).toBeNull();
  });

  it("falls back to 2 km for anything else", () => {
    expect(parseRadius(undefined)).toBe(2);
    expect(parseRadius("1000")).toBe(2);
    expect(parseRadius("x")).toBe(2);
  });

  it("round-trips through the form field", () => {
    for (const radius of [1, 2, 5, null]) expect(parseRadius(radiusToField(radius))).toBe(radius);
  });
});

describe("formatDistance", () => {
  it("shows metres under 1 km, rounded to 10 m", () => {
    expect(formatDistance(0.347, "es")).toBe("350 m");
    expect(formatDistance(0.001, "es")).toBe("10 m");
  });

  it("shows kilometres with one decimal in the visitor's language", () => {
    expect(formatDistance(1.24, "es")).toBe("1,2 km");
    expect(formatDistance(1.24, "en")).toBe("1.2 km");
    expect(formatDistance(3, "ca")).toBe("3 km");
  });
});
