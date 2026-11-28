/**
 * Pure helpers for drawing the printed map: which features are visible, how
 * much detail fits at the current zoom, and where names can go without
 * covering each other. No drawing here, so it is easy to test.
 */
import type { Bounds, Point, Projection } from "@/lib/pdf/project";
import type { RoadClass } from "@/lib/pdf/basemap";

export type LngLat = [number, number];
export type Box = { x: number; y: number; width: number; height: number };

const KM_PER_DEG_LAT = 110.574;
const kmPerDegLng = (lat: number) => 111.32 * Math.cos((lat * Math.PI) / 180);

/** Width and height of the area in kilometres. */
export function spanKm(bounds: Bounds): { width: number; height: number } {
  const midLat = (bounds.minLat + bounds.maxLat) / 2;
  return {
    width: (bounds.maxLng - bounds.minLng) * kmPerDegLng(midLat),
    height: (bounds.maxLat - bounds.minLat) * KM_PER_DEG_LAT,
  };
}

/** The area the frame really shows. It is wider or taller than `bounds` when the shapes differ. */
export function visibleBounds(projection: Projection, bounds: Bounds): Bounds {
  // The projection is linear: two known points give the scale on each axis.
  const a = projection.project(bounds.minLat, bounds.minLng);
  const b = projection.project(bounds.maxLat, bounds.maxLng);
  const lngPerPoint = (bounds.maxLng - bounds.minLng) / (b.x - a.x || 1);
  const latPerPoint = (bounds.maxLat - bounds.minLat) / (a.y - b.y || 1);
  return {
    minLng: bounds.minLng - a.x * lngPerPoint,
    maxLng: bounds.minLng + (projection.width - a.x) * lngPerPoint,
    maxLat: bounds.minLat + a.y * latPerPoint,
    minLat: bounds.minLat - (projection.height - a.y) * latPerPoint,
  };
}

/**
 * Which street classes to draw. A whole-city map with every small street is a
 * grey blur on A4, so small streets only appear when the map is zoomed in.
 */
export function roadClassesFor(widthKm: number): RoadClass[] {
  if (widthKm <= 8) return ["major", "primary", "secondary", "tertiary", "minor"];
  if (widthKm <= 16) return ["major", "primary", "secondary", "tertiary"];
  return ["major", "primary", "secondary"];
}

export function intersects(line: LngLat[], view: Bounds): boolean {
  let [minLng, minLat, maxLng, maxLat] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const [lng, lat] of line) {
    if (lng < minLng) minLng = lng;
    if (lng > maxLng) maxLng = lng;
    if (lat < minLat) minLat = lat;
    if (lat > maxLat) maxLat = lat;
  }
  return maxLng >= view.minLng && minLng <= view.maxLng && maxLat >= view.minLat && minLat <= view.maxLat;
}

/** Twice the signed area; positive for counter-clockwise rings in longitude/latitude. */
export function signedArea(ring: LngLat[]): number {
  let sum = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    sum += (ring[j][0] - ring[i][0]) * (ring[j][1] + ring[i][1]);
  }
  return sum;
}

/**
 * One SVG path for many lines or rings, skipping those outside the view.
 * Drawing a whole layer as one path keeps the PDF small and fast. Rings are
 * all turned the same way round first: with the default fill rule, a ring
 * drawn the other way inside another one would cut a hole in it (a wood inside
 * a park showed up as a white square).
 */
export function layerPath(lines: LngLat[][], projection: Projection, view: Bounds, closed: boolean): string {
  const parts: string[] = [];
  for (const raw of lines) {
    if (raw.length < 2 || !intersects(raw, view)) continue;
    const line = closed && signedArea(raw) < 0 ? [...raw].reverse() : raw;
    parts.push(
      line
        .map(([lng, lat], i) => {
          const { x, y } = projection.project(lat, lng);
          return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
        })
        .join(" ") + (closed ? " Z" : ""),
    );
  }
  return parts.join(" ");
}

export function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** Rough text width for Atkinson Hyperlegible; good enough to keep names apart. */
export function textWidth(text: string, fontSize: number, bold = false): number {
  return text.length * fontSize * (bold ? 0.6 : 0.54);
}

/** Keeps track of what is already on the map, so a new name can be checked against it. */
export class Occupancy {
  private boxes: Box[] = [];
  constructor(private frame: { width: number; height: number }, private margin = 2) {}

  fits(box: Box): boolean {
    const m = this.margin;
    if (box.x < m || box.y < m || box.x + box.width > this.frame.width - m || box.y + box.height > this.frame.height - m) {
      return false;
    }
    return !this.boxes.some((other) => overlaps(box, other));
  }

  add(box: Box): void {
    this.boxes.push(box);
  }

  /** Adds the box if it fits. */
  claim(box: Box): boolean {
    if (!this.fits(box)) return false;
    this.add(box);
    return true;
  }
}

export type RoadLabel = { text: string; at: Point; angle: number; box: Box };

/**
 * A place to write a street name: the middle of the longest straight stretch
 * that is visible, turned to follow the street and never upside down.
 */
export function roadLabel(text: string, lines: Point[][], fontSize: number, frame: { width: number; height: number }): RoadLabel | null {
  const width = textWidth(text, fontSize);
  let best: { a: Point; b: Point; length: number } | null = null;
  for (const line of lines) {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const length = Math.hypot(b.x - a.x, b.y - a.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const visible = mid.x > 0 && mid.y > 0 && mid.x < frame.width && mid.y < frame.height;
      if (visible && length >= width * 1.15 && (!best || length > best.length)) best = { a, b, length };
    }
  }
  if (!best) return null;
  const at = { x: (best.a.x + best.b.x) / 2, y: (best.a.y + best.b.y) / 2 };
  let angle = (Math.atan2(best.b.y - best.a.y, best.b.x - best.a.x) * 180) / Math.PI;
  if (angle > 90) angle -= 180;
  if (angle < -90) angle += 180;
  // Box around the turned text, for collision checks.
  const r = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.abs(Math.cos(r)), Math.abs(Math.sin(r))];
  const [w, h] = [width * cos + fontSize * sin, width * sin + fontSize * cos];
  return { text, at, angle, box: { x: at.x - w / 2, y: at.y - h / 2, width: w, height: h } };
}

/** Distance in metres between two positions given as [lng, lat]. */
export function distanceM(a: LngLat, b: LngLat): number {
  return Math.hypot((a[0] - b[0]) * kmPerDegLng((a[1] + b[1]) / 2), (a[1] - b[1]) * KM_PER_DEG_LAT) * 1000;
}

/** A scale bar length that is a round number and about a fifth of the map width. */
export function scaleBar(widthKm: number, widthPt: number): { km: number; points: number; label: string } {
  const target = widthKm / 5;
  const steps = [0.1, 0.2, 0.25, 0.5, 1, 2, 2.5, 5, 10];
  const km = steps.reduce((best, step) => (Math.abs(step - target) < Math.abs(best - target) ? step : best), steps[0]);
  return { km, points: (km / widthKm) * widthPt, label: km < 1 ? `${km * 1000} m` : `${km} km` };
}

export function pointInRing(p: Point, ring: Point[]): boolean {
  return insideRing(p, ring);
}

function insideRing(p: Point, ring: Point[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[i], ring[j]];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) inside = !inside;
  }
  return inside;
}

function distanceToRing(p: Point, ring: Point[]): number {
  let best = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[j], ring[i]];
    const [dx, dy] = [b.x - a.x, b.y - a.y];
    const length2 = dx * dx + dy * dy;
    const t = length2 ? Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length2)) : 0;
    best = Math.min(best, Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy)));
  }
  return best;
}

/**
 * Places to write an area's name, best first: visible points inside the area,
 * ordered by how far they are from its edges and from the frame edge. Works on
 * outlines already projected to the page, so it follows zoom and clipping.
 */
export function labelSpots(rings: Point[][], frame: { width: number; height: number }, steps = 24): { point: Point; room: number }[] {
  const all = rings.flat();
  if (!all.length) return [];
  const left = Math.max(Math.min(...all.map((p) => p.x)), 0);
  const right = Math.min(Math.max(...all.map((p) => p.x)), frame.width);
  const top = Math.max(Math.min(...all.map((p) => p.y)), 0);
  const bottom = Math.min(Math.max(...all.map((p) => p.y)), frame.height);
  if (left >= right || top >= bottom) return [];
  const spots: { point: Point; room: number }[] = [];
  for (let i = 0; i <= steps; i++) {
    for (let j = 0; j <= steps; j++) {
      const point = { x: left + ((right - left) * i) / steps, y: top + ((bottom - top) * j) / steps };
      const ring = rings.find((r) => insideRing(point, r));
      if (!ring) continue;
      const room = Math.min(distanceToRing(point, ring), point.x, frame.width - point.x, point.y, frame.height - point.y);
      spots.push({ point, room });
    }
  }
  return spots.sort((a, b) => b.room - a.room);
}

/**
 * Scale of the detail map: 1 cm on paper is 125 m. Streets and their names are
 * readable, and the A4 map covers about 2.3 km across, a walk of half an hour.
 */
export const DETAIL_SCALE = 12_500;
/** PDF points per kilometre at DETAIL_SCALE (72 points per inch). */
export const POINTS_PER_KM = (1_000_000 / DETAIL_SCALE / 25.4) * 72;

/**
 * The area of a detail map at DETAIL_SCALE, centred on the given positions, or
 * null when they do not fit with `margin` points to spare on every side (then
 * the map shows the city instead).
 */
export function detailBounds(
  positions: { lat: number; lng: number }[],
  width: number,
  height: number,
  margin: number,
): Bounds | null {
  if (positions.length === 0) return null;
  const lats = positions.map((p) => p.lat);
  const lngs = positions.map((p) => p.lng);
  const midLat = (Math.min(...lats) + Math.max(...lats)) / 2;
  const midLng = (Math.min(...lngs) + Math.max(...lngs)) / 2;
  const kmLng = kmPerDegLng(midLat);
  const spanXKm = (Math.max(...lngs) - Math.min(...lngs)) * kmLng;
  const spanYKm = (Math.max(...lats) - Math.min(...lats)) * KM_PER_DEG_LAT;
  const usableX = (width - 2 * margin) / POINTS_PER_KM;
  const usableY = (height - 2 * margin) / POINTS_PER_KM;
  if (spanXKm > usableX || spanYKm > usableY) return null;
  const halfLat = height / POINTS_PER_KM / KM_PER_DEG_LAT / 2;
  const halfLng = width / POINTS_PER_KM / kmLng / 2;
  return { minLat: midLat - halfLat, maxLat: midLat + halfLat, minLng: midLng - halfLng, maxLng: midLng + halfLng };
}

/**
 * How tall the map should be: the short map when the places fit on it at the
 * detail scale, the tall one when they only fit there, and otherwise the size
 * for a city map (tall when there are many places, so numbers have room).
 */
export function mapHeightFor(
  positions: { lat: number; lng: number }[],
  width: number,
  margin: number,
  heights: { short: number; tall: number },
): number {
  if (detailBounds(positions, width, heights.short, margin)) return heights.short;
  if (detailBounds(positions, width, heights.tall, margin)) return heights.tall;
  return positions.length > 25 ? heights.tall : heights.short;
}

export type DetailPlan<T> = {
  /** Area of the large map, at DETAIL_SCALE. */
  bounds: Bounds;
  /** Places on the large map. */
  inside: T[];
  /** Places too far away for it; they go on the small overview map. */
  outside: T[];
};

/**
 * Plans the A4 map: a large map at DETAIL_SCALE plus, when needed, a small
 * map of the whole city for the places that do not fit on it.
 *
 * The large map is centred on the visitor's position when there is one.
 * Otherwise on the part of the city with the most `preferred` places (what the
 * person asked for, not the Social Services that every selection includes).
 * A place counts as inside when it is at least `margin` points from the edge.
 */
export function planDetailMap<T extends { lat: number; lng: number }>(
  places: T[],
  focus: { lat: number; lng: number } | null,
  width: number,
  height: number,
  margin: number,
  preferred: (place: T) => boolean = () => true,
): DetailPlan<T> | null {
  const frameAround = (lat: number, lng: number): Bounds => {
    const halfLat = height / POINTS_PER_KM / KM_PER_DEG_LAT / 2;
    const halfLng = width / POINTS_PER_KM / kmPerDegLng(lat) / 2;
    return { minLat: lat - halfLat, maxLat: lat + halfLat, minLng: lng - halfLng, maxLng: lng + halfLng };
  };
  const inner = (b: Bounds): Bounds => {
    const dLat = margin / POINTS_PER_KM / KM_PER_DEG_LAT;
    const dLng = margin / POINTS_PER_KM / kmPerDegLng((b.minLat + b.maxLat) / 2);
    return { minLat: b.minLat + dLat, maxLat: b.maxLat - dLat, minLng: b.minLng + dLng, maxLng: b.maxLng - dLng };
  };
  const contains = (b: Bounds, p: { lat: number; lng: number }) =>
    p.lat >= b.minLat && p.lat <= b.maxLat && p.lng >= b.minLng && p.lng <= b.maxLng;
  const split = (bounds: Bounds): DetailPlan<T> => {
    const area = inner(bounds);
    return { bounds, inside: places.filter((p) => contains(area, p)), outside: places.filter((p) => !contains(area, p)) };
  };

  if (focus) return split(frameAround(focus.lat, focus.lng));
  if (places.length === 0) return null;

  // Try a map centred on each place; keep the one that holds the most of what was asked for.
  const wanted = places.some(preferred) ? places.filter(preferred) : places;
  let best: T[] = [];
  for (const centre of wanted) {
    const area = inner(frameAround(centre.lat, centre.lng));
    const held = wanted.filter((p) => contains(area, p));
    if (held.length > best.length) best = held;
  }
  // Centre on the places it holds, so they sit in the middle rather than at an edge.
  const lat = (Math.min(...best.map((p) => p.lat)) + Math.max(...best.map((p) => p.lat))) / 2;
  const lng = (Math.min(...best.map((p) => p.lng)) + Math.max(...best.map((p) => p.lng))) / 2;
  return split(frameAround(lat, lng));
}
