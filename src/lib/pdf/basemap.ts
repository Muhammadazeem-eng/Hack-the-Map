import data from "@/data/print-map/basemap.json";
import landmarkData from "@/data/print-map/landmarks.json";

/**
 * The background of the printed map, built once from OpenStreetMap by
 * scripts/build-print-basemap.ts. All positions are [longitude, latitude],
 * like the district outlines.
 */

type LngLat = [number, number];

export type RoadClass = "major" | "primary" | "secondary" | "tertiary" | "minor";

/** One street (or the unnamed streets of one class), as the separate pieces it is drawn with. */
export type BasemapRoad = { cls: RoadClass; name?: string; lines: LngLat[][] };

export type MetroLine = { ref: string; colour: string; paths: LngLat[][] };

export type MetroStation = { name: string; point: LngLat; lines: string[] };

/** A place everybody knows, drawn with a star and a short name (scripts/build-print-landmarks.ts). */
export type Landmark = { label: string; point: LngLat };

export type Basemap = {
  /** Credit line that must be printed with the map. */
  source: string;
  generated: string;
  /** [west, south, east, north]. The background is empty outside it. */
  extent: [number, number, number, number];
  /** Every town in the area, Barcelona included. Together they are the land; the rest is sea. */
  towns: { name: string; rings: LngLat[][] }[];
  green: LngLat[][];
  water: LngLat[][];
  roads: BasemapRoad[];
  metro: { lines: MetroLine[]; stations: MetroStation[] };
};

/**
 * Stored form: every line or ring is a flat list of whole numbers, the first
 * point in 1/100000 degree and each next point as the difference to the one
 * before. It keeps the file about half the size of plain coordinates.
 */
export type Encoded = number[];

export type StoredBasemap = Omit<Basemap, "towns" | "green" | "water" | "roads" | "metro"> & {
  towns: { name: string; rings: Encoded[] }[];
  green: Encoded[];
  water: Encoded[];
  roads: { cls: RoadClass; name?: string; lines: Encoded[] }[];
  metro: { lines: { ref: string; colour: string; paths: Encoded[] }[]; stations: MetroStation[] };
};

const SCALE = 1e5;

export function encodeLine(points: LngLat[]): Encoded {
  const out: number[] = [];
  let [px, py] = [0, 0];
  for (const [lng, lat] of points) {
    const [x, y] = [Math.round(lng * SCALE), Math.round(lat * SCALE)];
    out.push(x - px, y - py);
    [px, py] = [x, y];
  }
  return out;
}

export function decodeLine(encoded: Encoded): LngLat[] {
  const out: LngLat[] = [];
  let [x, y] = [0, 0];
  for (let i = 0; i + 1 < encoded.length; i += 2) {
    x += encoded[i];
    y += encoded[i + 1];
    out.push([x / SCALE, y / SCALE]);
  }
  return out;
}

export function decodeBasemap(stored: StoredBasemap): Basemap {
  return {
    ...stored,
    towns: stored.towns.map((t) => ({ name: t.name, rings: t.rings.map(decodeLine) })),
    green: stored.green.map(decodeLine),
    water: stored.water.map(decodeLine),
    roads: stored.roads.map((r) => ({ ...r, lines: r.lines.map(decodeLine) })),
    metro: {
      lines: stored.metro.lines.map((l) => ({ ...l, paths: l.paths.map(decodeLine) })),
      stations: stored.metro.stations,
    },
  };
}

export const basemap: Basemap = decodeBasemap(data as StoredBasemap);

export const landmarks = landmarkData as Landmark[];
