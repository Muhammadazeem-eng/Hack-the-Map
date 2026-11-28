import { describe, expect, it } from "vitest";
import { districtOutlines } from "@/data/district-outlines";
import { districts, districtSlugs } from "@/data/districts";
import { boundsFor, createProjection, ringToPath, spreadMarkers } from "./project";

const city = { minLat: 41.31, maxLat: 41.47, minLng: 2.05, maxLng: 2.23 };

describe("createProjection", () => {
  const projection = createProjection(city, 500, 400);

  it("puts north at the top and east on the right", () => {
    const north = projection.project(41.46, 2.14);
    const south = projection.project(41.32, 2.14);
    const east = projection.project(41.39, 2.22);
    const west = projection.project(41.39, 2.06);
    expect(north.y).toBeLessThan(south.y);
    expect(east.x).toBeGreaterThan(west.x);
  });

  it("keeps everything inside the drawing area", () => {
    for (const [lat, lng] of [[city.minLat, city.minLng], [city.maxLat, city.maxLng], [41.39, 2.14]]) {
      const { x, y } = projection.project(lat, lng);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(500);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(400);
    }
  });

  it("does not distort shapes: a kilometre is the same length in both directions", () => {
    const origin = projection.project(41.39, 2.14);
    const northOneKm = projection.project(41.39 + 1 / 111.2, 2.14);
    const eastOneKm = projection.project(41.39, 2.14 + 1 / (111.2 * Math.cos((41.39 * Math.PI) / 180)));
    expect(Math.abs(origin.y - northOneKm.y)).toBeCloseTo(Math.abs(eastOneKm.x - origin.x), 0);
  });
});

describe("boundsFor", () => {
  it("uses the whole city when there are no places", () => {
    expect(boundsFor([], city)).toEqual(city);
  });

  it("zooms to the places but never closer than a few kilometres", () => {
    const bounds = boundsFor([{ lat: 41.38, lng: 2.17 }], city);
    expect(bounds.maxLat - bounds.minLat).toBeGreaterThanOrEqual(0.03);
    expect(bounds.minLat).toBeLessThan(41.38);
    expect(bounds.maxLat).toBeGreaterThan(41.38);
  });

  it("contains every place with a margin", () => {
    const places = [{ lat: 41.36, lng: 2.1 }, { lat: 41.44, lng: 2.2 }];
    const bounds = boundsFor(places, city);
    for (const place of places) {
      expect(place.lat).toBeGreaterThan(bounds.minLat);
      expect(place.lat).toBeLessThan(bounds.maxLat);
      expect(place.lng).toBeGreaterThan(bounds.minLng);
      expect(place.lng).toBeLessThan(bounds.maxLng);
    }
  });
});

describe("spreadMarkers", () => {
  const area = { width: 300, height: 200 };

  it("leaves markers alone when they do not overlap", () => {
    const spread = spreadMarkers([{ item: 1, point: { x: 50, y: 50 } }, { item: 2, point: { x: 150, y: 50 } }], 16, area);
    expect(spread.map((m) => m.position)).toEqual([{ x: 50, y: 50 }, { x: 150, y: 50 }]);
  });

  it("separates markers that share a spot, and remembers where they belong", () => {
    const same = { x: 100, y: 100 };
    const spread = spreadMarkers([1, 2, 3, 4, 5].map((item) => ({ item, point: { ...same } })), 16, area);
    for (let i = 0; i < spread.length; i += 1) {
      expect(spread[i].anchor).toEqual(same);
      for (let j = i + 1; j < spread.length; j += 1) {
        const d = Math.hypot(spread[i].position.x - spread[j].position.x, spread[i].position.y - spread[j].position.y);
        expect(d).toBeGreaterThanOrEqual(15);
      }
    }
  });

  it("keeps markers inside the drawing area", () => {
    const spread = spreadMarkers([1, 2, 3].map((item) => ({ item, point: { x: 2, y: 2 } })), 16, area);
    for (const marker of spread) {
      expect(marker.position.x).toBeGreaterThanOrEqual(8);
      expect(marker.position.y).toBeGreaterThanOrEqual(8);
    }
  });
});

describe("district outlines", () => {
  it("cover all ten districts", () => {
    expect(Object.keys(districtOutlines).sort()).toEqual([...districtSlugs].sort());
  });

  it("each contain their own centre point, so markers land in the right district", () => {
    const inside = (ring: [number, number][], lng: number, lat: number) => {
      let result = false;
      for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        if (yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi) result = !result;
      }
      return result;
    };
    for (const district of districts) {
      const hit = districtOutlines[district.slug].some((ring) => inside(ring, district.centroid.lng, district.centroid.lat));
      expect(hit, district.name).toBe(true);
    }
  });

  it("turn into a closed path", () => {
    const path = ringToPath(districtOutlines["ciutat-vella"][0], createProjection(city, 500, 400));
    expect(path.startsWith("M")).toBe(true);
    expect(path.endsWith("Z")).toBe(true);
  });
});
