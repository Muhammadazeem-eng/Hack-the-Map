import { describe, expect, it } from "vitest";
import { basemap, decodeLine, encodeLine } from "@/lib/pdf/basemap";
import { barcelonaBounds } from "@/data/districts";
import {
  detailBounds,
  distanceM,
  mapHeightFor,
  planDetailMap,
  POINTS_PER_KM,
  labelSpots,
  layerPath,
  Occupancy,
  roadClassesFor,
  roadLabel,
  scaleBar,
  signedArea,
  spanKm,
  visibleBounds,
} from "./map-layers";
import { createProjection } from "./project";

const frame = { width: 520, height: 300 };

describe("basemap data", () => {
  it("stores lines losslessly at 1/100000 degree", () => {
    const line: [number, number][] = [[2.17012, 41.38754], [2.17101, 41.38699], [2.16998, 41.388]];
    expect(decodeLine(encodeLine(line))).toEqual(line);
  });

  it("has the layers the map needs, and the credit it must print", () => {
    expect(basemap.source).toContain("OpenStreetMap");
    expect(basemap.towns.map((t) => t.name)).toEqual(expect.arrayContaining(["Barcelona", "l'Hospitalet de Llobregat", "Badalona"]));
    expect(basemap.roads.length).toBeGreaterThan(1000);
    expect(basemap.metro.lines.map((l) => l.ref)).toEqual(expect.arrayContaining(["L1", "L2", "L3", "L4", "L5"]));
  });

  it("knows which lines stop at a station", () => {
    const paralel = basemap.metro.stations.find((s) => s.name === "Paral·lel");
    expect(paralel?.lines).toEqual(expect.arrayContaining(["L2", "L3"]));
  });

  it("reaches far enough around the city for a wide map", () => {
    const [west, south, east, north] = basemap.extent;
    expect(west).toBeLessThan(barcelonaBounds.minLng - 0.1);
    expect(east).toBeGreaterThan(barcelonaBounds.maxLng + 0.1);
    expect(south).toBeLessThan(barcelonaBounds.minLat);
    expect(north).toBeGreaterThan(barcelonaBounds.maxLat);
  });
});

describe("visibleBounds", () => {
  it("covers more than the requested area when the frame is wider than the area", () => {
    const projection = createProjection(barcelonaBounds, frame.width, frame.height, 10);
    const view = visibleBounds(projection, barcelonaBounds);
    expect(view.minLng).toBeLessThan(barcelonaBounds.minLng);
    expect(view.maxLng).toBeGreaterThan(barcelonaBounds.maxLng);
    expect(view.minLat).toBeLessThanOrEqual(barcelonaBounds.minLat + 1e-9);
    // The corners of the view land on the corners of the frame.
    const corner = projection.project(view.maxLat, view.minLng);
    expect(corner.x).toBeCloseTo(0, 3);
    expect(corner.y).toBeCloseTo(0, 3);
  });
});

describe("level of detail", () => {
  it("draws small streets only when zoomed in", () => {
    expect(roadClassesFor(5)).toContain("minor");
    expect(roadClassesFor(12)).not.toContain("minor");
    expect(roadClassesFor(30)).toEqual(["major", "primary", "secondary"]);
  });

  it("measures the area in kilometres", () => {
    const { width, height } = spanKm(barcelonaBounds);
    expect(width).toBeGreaterThan(14);
    expect(width).toBeLessThan(18);
    expect(height).toBeGreaterThan(19);
    expect(height).toBeLessThan(21);
  });

  it("turns all rings the same way, so a ring inside another does not cut a hole", () => {
    const projection = createProjection(barcelonaBounds, frame.width, frame.height);
    const outer: [number, number][] = [[2.1, 41.35], [2.2, 41.35], [2.2, 41.45], [2.1, 41.45]];
    const inner: [number, number][] = [[2.12, 41.37], [2.12, 41.4], [2.15, 41.4], [2.15, 41.37]];
    expect(Math.sign(signedArea(outer))).not.toBe(Math.sign(signedArea(inner)));
    const path = layerPath([outer, inner], projection, barcelonaBounds, true);
    const rings = path.split("M").filter(Boolean).map((part) =>
      part.replace(/ Z/, "").split(/ L/).map((xy) => xy.trim().split(" ").map(Number)),
    );
    const turn = (ring: number[][]) =>
      ring.reduce((sum, [x, y], i) => {
        const [nx, ny] = ring[(i + 1) % ring.length];
        return sum + (nx - x) * (ny + y);
      }, 0);
    expect(Math.sign(turn(rings[0]))).toBe(Math.sign(turn(rings[1])));
  });

  it("leaves out lines that are not in view", () => {
    const projection = createProjection(barcelonaBounds, frame.width, frame.height);
    const inside: [number, number][] = [[2.17, 41.39], [2.18, 41.4]];
    const outside: [number, number][] = [[3.0, 42.0], [3.1, 42.1]];
    const path = layerPath([inside, outside], projection, barcelonaBounds, false);
    expect(path.match(/M/g)).toHaveLength(1);
  });
});

describe("names", () => {
  it("does not let two names overlap or leave the frame", () => {
    const room = new Occupancy(frame);
    expect(room.claim({ x: 10, y: 10, width: 50, height: 8 })).toBe(true);
    expect(room.claim({ x: 40, y: 12, width: 50, height: 8 })).toBe(false);
    expect(room.claim({ x: 500, y: 10, width: 50, height: 8 })).toBe(false);
    expect(room.claim({ x: 70, y: 10, width: 50, height: 8 })).toBe(true);
  });

  it("writes a street name along the street and never upside down", () => {
    const line = [{ x: 300, y: 100 }, { x: 100, y: 200 }];
    const label = roadLabel("Avinguda Diagonal", [line], 5.5, frame);
    expect(label).not.toBeNull();
    expect(Math.abs(label?.angle ?? 99)).toBeLessThanOrEqual(90);
    expect(label?.at).toEqual({ x: 200, y: 150 });
  });

  it("does not name a street that is too short for its name", () => {
    expect(roadLabel("Avinguda Diagonal", [[{ x: 10, y: 10 }, { x: 20, y: 10 }]], 5.5, frame)).toBeNull();
  });

  it("finds room for an area name inside the visible part of the area", () => {
    const square = [{ x: -100, y: 50 }, { x: 200, y: 50 }, { x: 200, y: 250 }, { x: -100, y: 250 }];
    const [best] = labelSpots([square], frame);
    expect(best.point.x).toBeGreaterThan(0);
    expect(best.point.x).toBeLessThan(200);
    expect(best.point.y).toBeGreaterThan(50);
    expect(best.point.y).toBeLessThan(250);
  });
});

describe("scale bar", () => {
  it("is a round distance of about a fifth of the map", () => {
    expect(scaleBar(10, 500)).toEqual({ km: 2, points: 100, label: "2 km" });
    expect(scaleBar(2.4, 480).label).toBe("500 m");
  });

  it("measures distances in metres", () => {
    // Plaça de Catalunya to Arc de Triomf is a little under 1.4 km.
    expect(distanceM([2.17, 41.387], [2.1807, 41.391])).toBeGreaterThan(900);
    expect(distanceM([2.17, 41.387], [2.1807, 41.391])).toBeLessThan(1400);
  });
});

describe("detail map", () => {
  const raval = [
    { lat: 41.3806, lng: 2.1665 },
    { lat: 41.3795, lng: 2.1705 },
    { lat: 41.3832, lng: 2.1690 },
  ];

  it("is 1:12,500: one kilometre is 8 cm on paper", () => {
    expect(POINTS_PER_KM).toBeCloseTo((80 / 25.4) * 72, 5);
  });

  it("frames places within walking distance at the fixed scale, centred on them", () => {
    const b = detailBounds(raval, 520, 300, 15);
    expect(b).not.toBeNull();
    if (!b) return;
    const { width, height } = spanKm(b);
    expect(width).toBeCloseTo(520 / POINTS_PER_KM, 2);
    expect(height).toBeCloseTo(300 / POINTS_PER_KM, 2);
    for (const p of raval) {
      expect(p.lat).toBeGreaterThan(b.minLat);
      expect(p.lat).toBeLessThan(b.maxLat);
      expect(p.lng).toBeGreaterThan(b.minLng);
      expect(p.lng).toBeLessThan(b.maxLng);
    }
  });

  it("gives up when the places are too far apart, so the city map is used", () => {
    const spread = [...raval, { lat: 41.437, lng: 2.17 }]; // Nou Barris, 6 km north
    expect(detailBounds(spread, 520, 470, 15)).toBeNull();
  });

  it("chooses the short map, the tall one, or the city size", () => {
    const heights = { short: 300, tall: 470 };
    expect(mapHeightFor(raval, 520, 15, heights)).toBe(300);
    const northSouth = [{ lat: 41.375, lng: 2.17 }, { lat: 41.389, lng: 2.17 }]; // 1.6 km apart
    expect(mapHeightFor(northSouth, 520, 15, heights)).toBe(470);
    const city = [{ lat: 41.36, lng: 2.1 }, { lat: 41.44, lng: 2.2 }];
    expect(mapHeightFor(city, 520, 15, heights)).toBe(300);
  });
});

describe("planDetailMap", () => {
  type Place = { name: string; lat: number; lng: number; social?: boolean };
  const place = (name: string, lat: number, lng: number, social = false): Place => ({ name, lat, lng, social });
  // Real places: three in the Raval, Social Services spread from Sants to Sant Martí.
  const raval = [place("a", 41.3806, 2.1665), place("b", 41.3795, 2.1705), place("c", 41.3832, 2.169)];
  const social = [place("SAIER", 41.377961, 2.145049, true), place("CAE", 41.39847, 2.200857, true)];

  it("centres the large map on the visitor's position", () => {
    const here = { lat: 41.385, lng: 2.17 };
    const plan = planDetailMap([...raval, ...social], here, 521, 470, 15);
    expect(plan).not.toBeNull();
    if (!plan) return;
    expect((plan.bounds.minLat + plan.bounds.maxLat) / 2).toBeCloseTo(here.lat, 6);
    expect((plan.bounds.minLng + plan.bounds.maxLng) / 2).toBeCloseTo(here.lng, 6);
    expect(spanKm(plan.bounds).width).toBeCloseTo(521 / POINTS_PER_KM, 2);
  });

  it("puts far places, such as Social Services across the city, on the overview instead", () => {
    const plan = planDetailMap([...raval, ...social], { lat: 41.381, lng: 2.168 }, 521, 470, 15);
    expect(plan?.inside.map((p) => p.name).sort()).toEqual(["a", "b", "c"]);
    expect(plan?.outside.map((p) => p.name).sort()).toEqual(["CAE", "SAIER"]);
  });

  it("without a position, centres on what was asked for, not on the Social Services", () => {
    const plan = planDetailMap([...social, ...raval], null, 521, 470, 15, (p) => !p.social);
    expect(plan?.inside.map((p) => p.name).sort()).toEqual(["a", "b", "c"]);
  });

  it("picks the part of the city with the most places", () => {
    const north = [place("n", 41.437, 2.17)];
    const plan = planDetailMap([...north, ...raval], null, 521, 470, 15);
    expect(plan?.inside).toHaveLength(3);
    expect(plan?.outside.map((p) => p.name)).toEqual(["n"]);
  });

  it("has nothing to plan without places or a position", () => {
    expect(planDetailMap([], null, 521, 470, 15)).toBeNull();
  });
});
