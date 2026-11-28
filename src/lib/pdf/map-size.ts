import type { NumberedResource } from "@/lib/guide/filters";
import type { PrintPosition } from "@/lib/validation/print-position";

/** A4 is 595pt wide; the page has 36pt margins and the map frame a 1pt border. */
export const MAP_WIDTH = 595 - 72 - 2;

/** A taller map when there are many places, so the numbers have room. */
export function mapHeight(places: number): number {
  return places > 25 ? 470 : 300;
}

/** Marker radius: slightly smaller when the map is crowded. */
export function markerRadius(places: number): number {
  return places > 25 ? 6.5 : 7.5;
}

/**
 * Height of the map on an A4 page. The detail map (see A4Map) is always the
 * tall one: centred on the person or on the places, it shows about 2.3 by 2 km,
 * a walk of around half an hour. Only an empty selection gets the short map.
 */
export function a4MapHeight(items: NumberedResource[], position?: PrintPosition | null): number {
  const located = items.some(({ resource }) => resource.lat !== null && resource.lng !== null);
  return located || position ? 470 : 300;
}
