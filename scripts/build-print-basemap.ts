import { mkdirSync, writeFileSync } from "node:fs";
import { districtOutlines } from "../src/data/district-outlines";
import { encodeLine, type Basemap, type BasemapRoad, type RoadClass, type StoredBasemap } from "../src/lib/pdf/basemap";

/**
 * Builds the background of the printed map from OpenStreetMap data, once, and
 * stores it in the repository so that making a PDF never calls an outside
 * service. No API key is needed.
 *
 *   npx tsx scripts/build-print-basemap.ts
 *
 * Data © OpenStreetMap contributors, ODbL. Fetched from the public Overpass API.
 * Writes src/data/print-map/basemap.json.
 */

const OUTPUT_DIR = "src/data/print-map";
const OUTPUT = `${OUTPUT_DIR}/basemap.json`;
const OVERPASS = "https://overpass-api.de/api/interpreter";
const USER_AGENT = "hack-the-map-print-basemap-builder";
/**
 * How far around Barcelona each layer reaches, in km [east-west, north-south].
 * The PDF map is often wide and short, so with places spread over the city it
 * shows a lot of land to the west: towns, parks and main roads reach far enough
 * to fill it. Small streets only matter when the map is zoomed in, which only
 * happens around places inside the city.
 */
const MARGIN_KM: [number, number] = [12, 6];
const TERTIARY_MARGIN_KM = 5;
const MINOR_MARGIN_KM = 1.5;

type LngLat = [number, number];
type Extent = { west: number; south: number; east: number; north: number };

// ---------------------------------------------------------------- fetching

async function overpass<T>(query: string): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    const response = await fetch(OVERPASS, {
      method: "POST",
      headers: { "User-Agent": USER_AGENT, "Content-Type": "application/x-www-form-urlencoded" },
      body: `data=${encodeURIComponent(query)}`,
    });
    if (response.ok) return (await response.json()) as T;
    if (attempt >= 4 || ![429, 502, 503, 504].includes(response.status)) {
      throw new Error(`Overpass: ${response.status} ${await response.text()}`);
    }
    console.log(`Overpass busy (${response.status}), retrying in ${attempt * 20} s`);
    await new Promise((resolve) => setTimeout(resolve, attempt * 20_000));
  }
}

type OsmGeometry = { lat: number; lon: number }[];
type OsmWay = { type: "way"; id: number; tags?: Record<string, string>; geometry?: OsmGeometry };
type OsmMember = { type: string; ref: number; role: string; geometry?: OsmGeometry };
type OsmRelation = { type: "relation"; id: number; tags?: Record<string, string>; members?: OsmMember[] };
type OsmNode = { type: "node"; id: number; lat: number; lon: number; tags?: Record<string, string> };
type OsmElement = OsmWay | OsmRelation | OsmNode;

const line = (geometry: OsmGeometry): LngLat[] => geometry.map((p) => [p.lon, p.lat]);

// ---------------------------------------------------------------- geometry

const key = (p: LngLat) => `${p[0].toFixed(7)},${p[1].toFixed(7)}`;

/** Joins lines that share end points. Used for road pieces and for the outer boundary of areas. */
function joinLines(lines: LngLat[][]): LngLat[][] {
  const pool = lines.filter((l) => l.length >= 2).map((l) => [...l]);
  const out: LngLat[][] = [];
  while (pool.length) {
    let current = pool.pop() as LngLat[];
    let grown = true;
    while (grown) {
      grown = false;
      for (let i = 0; i < pool.length; i++) {
        const other = pool[i];
        const [cs, ce, os, oe] = [key(current[0]), key(current[current.length - 1]), key(other[0]), key(other[other.length - 1])];
        if (ce === os) current = [...current, ...other.slice(1)];
        else if (ce === oe) current = [...current, ...[...other].reverse().slice(1)];
        else if (cs === oe) current = [...other, ...current.slice(1)];
        else if (cs === os) current = [...[...other].reverse(), ...current.slice(1)];
        else continue;
        pool.splice(i, 1);
        grown = true;
        break;
      }
    }
    out.push(current);
  }
  return out;
}

const isClosed = (ring: LngLat[]) => ring.length > 3 && key(ring[0]) === key(ring[ring.length - 1]);

/** Douglas-Peucker with the tolerance in metres. */
function simplify(points: LngLat[], metres: number): LngLat[] {
  if (points.length < 3) return points;
  const kx = 111_320 * Math.cos((41.4 * Math.PI) / 180);
  const ky = 110_574;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack: [number, number][] = [[0, points.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop() as [number, number];
    const [ax, ay] = [points[first][0] * kx, points[first][1] * ky];
    const [bx, by] = [points[last][0] * kx, points[last][1] * ky];
    const [dx, dy] = [bx - ax, by - ay];
    const length2 = dx * dx + dy * dy;
    let worst = -1;
    let worstDistance = 0;
    for (let i = first + 1; i < last; i++) {
      const [px, py] = [points[i][0] * kx, points[i][1] * ky];
      const t = length2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length2)) : 0;
      const distance = Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
      if (distance > worstDistance) [worst, worstDistance] = [i, distance];
    }
    if (worstDistance > metres && worst > 0) {
      keep[worst] = 1;
      stack.push([first, worst], [worst, last]);
    }
  }
  return points.filter((_, i) => keep[i]);
}

/** Sutherland-Hodgman: the part of a ring inside the extent. */
function clipRing(ring: LngLat[], e: Extent): LngLat[] {
  const edges: [(p: LngLat) => boolean, (a: LngLat, b: LngLat) => LngLat][] = [
    [(p) => p[0] >= e.west, (a, b) => at(a, b, 0, e.west)],
    [(p) => p[0] <= e.east, (a, b) => at(a, b, 0, e.east)],
    [(p) => p[1] >= e.south, (a, b) => at(a, b, 1, e.south)],
    [(p) => p[1] <= e.north, (a, b) => at(a, b, 1, e.north)],
  ];
  let output = ring;
  for (const [inside, cut] of edges) {
    const input = output;
    output = [];
    for (let i = 0; i < input.length; i++) {
      const [current, previous] = [input[i], input[(i + input.length - 1) % input.length]];
      if (inside(current)) {
        if (!inside(previous)) output.push(cut(previous, current));
        output.push(current);
      } else if (inside(previous)) output.push(cut(previous, current));
    }
    if (!output.length) break;
  }
  return output;
}

function at(a: LngLat, b: LngLat, axis: 0 | 1, value: number): LngLat {
  const t = (value - a[axis]) / (b[axis] - a[axis]);
  return axis === 0 ? [value, a[1] + t * (b[1] - a[1])] : [a[0] + t * (b[0] - a[0]), value];
}

/** The pieces of a line inside the extent. */
function clipLine(points: LngLat[], e: Extent): LngLat[][] {
  const inside = (p: LngLat) => p[0] >= e.west && p[0] <= e.east && p[1] >= e.south && p[1] <= e.north;
  const pieces: LngLat[][] = [];
  let piece: LngLat[] = [];
  for (const p of points) {
    if (inside(p)) piece.push(p);
    else {
      if (piece.length) piece.push(p); // keep one point outside so the line runs to the edge
      if (piece.length >= 2) pieces.push(piece);
      piece = [];
    }
  }
  if (piece.length >= 2) pieces.push(piece);
  return pieces;
}

function areaM2(ring: LngLat[]): number {
  const kx = 111_320 * Math.cos((41.4 * Math.PI) / 180);
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    sum += ring[j][0] * kx * ring[i][1] * 110_574 - ring[i][0] * kx * ring[j][1] * 110_574;
  }
  return Math.abs(sum / 2);
}

function lengthM(points: LngLat[]): number {
  const kx = 111_320 * Math.cos((41.4 * Math.PI) / 180);
  let sum = 0;
  for (let i = 1; i < points.length; i++) {
    sum += Math.hypot((points[i][0] - points[i - 1][0]) * kx, (points[i][1] - points[i - 1][1]) * 110_574);
  }
  return sum;
}

const round = (p: LngLat): LngLat => [Math.round(p[0] * 1e5) / 1e5, Math.round(p[1] * 1e5) / 1e5];

/** Outer rings of closed ways and multipolygon relations. */
function areaRings(elements: OsmElement[]): { tags: Record<string, string>; rings: LngLat[][] }[] {
  const areas: { tags: Record<string, string>; rings: LngLat[][] }[] = [];
  for (const el of elements) {
    if (el.type === "way" && el.geometry) {
      const ring = line(el.geometry);
      if (isClosed(ring)) areas.push({ tags: el.tags ?? {}, rings: [ring] });
    } else if (el.type === "relation" && el.members) {
      const outer = el.members.filter((m) => m.type === "way" && m.role !== "inner" && m.geometry).map((m) => line(m.geometry as OsmGeometry));
      const rings = joinLines(outer).filter(isClosed);
      if (rings.length) areas.push({ tags: el.tags ?? {}, rings });
    }
  }
  return areas;
}

function prepareRings(rings: LngLat[][], extent: Extent, simplifyM: number, minAreaM2: number): LngLat[][] {
  return rings
    .map((ring) => clipRing(simplify(ring, simplifyM), extent).map(round))
    .filter((ring) => ring.length >= 3 && areaM2(ring) >= minAreaM2);
}

// ---------------------------------------------------------------- main

async function main() {
  const city = Object.values(districtOutlines).flat(2) as LngLat[];
  const cityExtent: Extent = {
    west: Math.min(...city.map((p) => p[0])),
    east: Math.max(...city.map((p) => p[0])),
    south: Math.min(...city.map((p) => p[1])),
    north: Math.max(...city.map((p) => p[1])),
  };
  const around = (kmX: number, kmY: number): Extent => {
    const dLat = kmY / 110.574;
    const dLng = kmX / (111.32 * Math.cos((41.4 * Math.PI) / 180));
    return {
      west: cityExtent.west - dLng,
      east: cityExtent.east + dLng,
      south: cityExtent.south - dLat,
      north: cityExtent.north + dLat,
    };
  };
  const toBbox = (e: Extent) => `${e.south},${e.west},${e.north},${e.east}`;
  const extent = around(...MARGIN_KM);
  const tertiaryExtent = around(TERTIARY_MARGIN_KM, TERTIARY_MARGIN_KM);
  const minorExtent = around(MINOR_MARGIN_KM, MINOR_MARGIN_KM);
  const bbox = toBbox(extent);

  // Towns, including Barcelona itself: their union is the land, the rest is sea.
  console.log("Towns...");
  const townData = await overpass<{ elements: OsmElement[] }>(
    `[out:json][timeout:180];rel["boundary"="administrative"]["admin_level"="8"](${bbox});out geom;`,
  );
  const towns = areaRings(townData.elements)
    .map(({ tags, rings }) => ({ name: tags.name ?? "", rings: prepareRings(rings, extent, 25, 1) }))
    .filter((t) => t.name && t.rings.length)
    .sort((a, b) => a.name.localeCompare(b.name, "ca"));

  console.log("Parks and water...");
  const greenData = await overpass<{ elements: OsmElement[] }>(
    `[out:json][timeout:180];(
      way["leisure"~"^(park|garden|nature_reserve)$"](${bbox});
      rel["leisure"~"^(park|garden|nature_reserve)$"](${bbox});
      way["landuse"~"^(forest|grass|recreation_ground|meadow|cemetery)$"](${bbox});
      rel["landuse"~"^(forest|grass|recreation_ground|meadow|cemetery)$"](${bbox});
      way["natural"~"^(wood|scrub|heath)$"](${bbox});
      rel["natural"~"^(wood|scrub|heath)$"](${bbox});
      rel["boundary"="protected_area"]["protect_class"~"^(2|5)$"](${bbox});
    );out geom;`,
  );
  // Natural parks (Collserola) are included as a whole: the woodland inside them
  // is mapped in square tiles with gaps, which looks like holes on paper.
  const green = areaRings(greenData.elements).flatMap(({ rings }) => prepareRings(rings, extent, 15, 20_000));

  const waterData = await overpass<{ elements: OsmElement[] }>(
    `[out:json][timeout:180];(
      way["natural"="water"](${bbox});rel["natural"="water"](${bbox});
      way["waterway"="riverbank"](${bbox});rel["waterway"="riverbank"](${bbox});
    );out geom;`,
  );
  const water = areaRings(waterData.elements).flatMap(({ rings }) => prepareRings(rings, extent, 10, 5_000));

  console.log("Roads...");
  const classOf: Record<string, RoadClass> = {
    motorway: "major", trunk: "major", motorway_link: "major", trunk_link: "major",
    primary: "primary", primary_link: "primary",
    secondary: "secondary", secondary_link: "secondary",
    tertiary: "tertiary", tertiary_link: "tertiary",
    residential: "minor", unclassified: "minor", living_street: "minor", pedestrian: "minor",
  };
  const highways = (cls: RoadClass[]) => Object.keys(classOf).filter((k) => cls.includes(classOf[k])).join("|");
  const roadData = { elements: [] as OsmWay[] };
  for (const [classes, area] of [
    [["major", "primary", "secondary"], extent],
    [["tertiary"], tertiaryExtent],
    [["minor"], minorExtent],
  ] as [RoadClass[], Extent][]) {
    const part = await overpass<{ elements: OsmWay[] }>(
      `[out:json][timeout:180];way["highway"~"^(${highways(classes)})$"](${toBbox(area)});out tags geom;`,
    );
    roadData.elements.push(...part.elements);
  }
  const roadExtent = (cls: RoadClass) => (cls === "minor" ? minorExtent : cls === "tertiary" ? tertiaryExtent : extent);
  const groups = new Map<string, { cls: RoadClass; name?: string; lines: LngLat[][] }>();
  for (const way of roadData.elements) {
    if (!way.geometry || !way.tags) continue;
    if (way.tags.area === "yes" || way.tags.tunnel === "yes") continue; // tunnels are not visible on the street
    const cls = classOf[way.tags.highway];
    const name = way.tags.name;
    const groupKey = `${cls}|${name ?? ""}`;
    const group = groups.get(groupKey) ?? { cls, name, lines: [] };
    group.lines.push(line(way.geometry));
    groups.set(groupKey, group);
  }
  const roads: BasemapRoad[] = [];
  for (const { cls, name, lines } of groups.values()) {
    const tolerance = cls === "minor" ? 6 : 8;
    const pieces = joinLines(lines)
      .flatMap((joined) => clipLine(simplify(joined, tolerance), roadExtent(cls)))
      .map((piece) => piece.map(round))
      .filter((points) => points.length >= 2 && (cls !== "minor" || lengthM(points) > 40));
    if (pieces.length) roads.push({ cls, ...(name ? { name } : {}), lines: pieces });
  }

  console.log("Metro...");
  const metroData = await overpass<{ elements: OsmElement[] }>(
    `[out:json][timeout:180];(
      rel["route"~"^(subway|light_rail)$"](${bbox});
      node["railway"="station"]["station"~"^(subway|light_rail)$"](${bbox});
      node["public_transport"="station"]["subway"="yes"](${bbox});
    );out geom;`,
  );
  const lineGroups = new Map<string, { ref: string; colour: string; ways: Map<number, LngLat[]> }>();
  for (const el of metroData.elements) {
    if (el.type !== "relation" || !el.tags?.ref || !el.members) continue;
    const ref = el.tags.ref.trim();
    if (!/^L\d+/.test(ref)) continue; // metro lines are "L1" to "L12"; skips trams and regional trains
    const group = lineGroups.get(ref) ?? { ref, colour: el.tags.colour ?? "#555555", ways: new Map() };
    for (const m of el.members) {
      if (m.type === "way" && m.geometry && !["platform", "stop", "station"].includes(m.role)) {
        group.ways.set(m.ref, line(m.geometry));
      }
    }
    lineGroups.set(ref, group);
  }
  const metroLines = [...lineGroups.values()]
    .map(({ ref, colour, ways }) => ({
      ref,
      colour,
      paths: joinLines([...ways.values()])
        .flatMap((l) => clipLine(simplify(l, 10), extent))
        .map((l) => l.map(round)),
    }))
    .filter((l) => l.paths.length)
    .sort((a, b) => Number(a.ref.slice(1).replace(/\D.*/, "")) - Number(b.ref.slice(1).replace(/\D.*/, "")));

  const near = (p: LngLat, q: LngLat) => lengthM([p, q]) < 150;
  const stations: { name: string; point: LngLat; lines: string[] }[] = [];
  for (const el of metroData.elements) {
    if (el.type !== "node" || !el.tags?.name) continue;
    const point = round([el.lon, el.lat]);
    if (stations.some((s) => s.name === el.tags?.name && near(s.point, point))) continue;
    const lines = metroLines
      .filter((l) => l.paths.some((path) => path.some((q, i) => i > 0 && distanceToSegmentM(point, path[i - 1], q) < 90)))
      .map((l) => l.ref);
    if (lines.length) stations.push({ name: el.tags.name, point, lines });
  }

  const basemap: Basemap = {
    source: "© OpenStreetMap contributors (ODbL)",
    generated: new Date().toISOString().slice(0, 10),
    extent: [extent.west, extent.south, extent.east, extent.north],
    towns,
    green,
    water,
    roads,
    metro: { lines: metroLines, stations },
  };
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const stored: StoredBasemap = {
    ...basemap,
    towns: towns.map((t) => ({ name: t.name, rings: t.rings.map(encodeLine) })),
    green: green.map(encodeLine),
    water: water.map(encodeLine),
    roads: roads.map((r) => ({ ...r, lines: r.lines.map(encodeLine) })),
    metro: { lines: metroLines.map((l) => ({ ...l, paths: l.paths.map(encodeLine) })), stations },
  };
  const json = JSON.stringify(stored);
  writeFileSync(OUTPUT, json);
  const points = (n: unknown): number => (Array.isArray(n) ? (typeof n[0] === "number" ? 1 : n.reduce((s: number, x: unknown) => s + points(x), 0)) : 0);
  console.log(
    `Wrote ${OUTPUT} (${(json.length / 1024).toFixed(0)} KB): ${towns.length} towns, ${green.length} green areas, ` +
      `${water.length} water areas, ${roads.length} streets (${points(roads.map((r) => r.lines))} points), ` +
      `${metroLines.length} metro lines, ${stations.length} stations.`,
  );
  const byClass = new Map<string, number>();
  for (const r of roads) byClass.set(r.cls, (byClass.get(r.cls) ?? 0) + r.lines.reduce((n, l) => n + l.length, 0));
  console.log("Road points per class:", Object.fromEntries(byClass));
}

function distanceToSegmentM(p: LngLat, a: LngLat, b: LngLat): number {
  const kx = 111_320 * Math.cos((41.4 * Math.PI) / 180);
  const [px, py, ax, ay, bx, by] = [p[0] * kx, p[1] * 110_574, a[0] * kx, a[1] * 110_574, b[0] * kx, b[1] * 110_574];
  const [dx, dy] = [bx - ax, by - ay];
  const length2 = dx * dx + dy * dy;
  const t = length2 ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / length2)) : 0;
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
