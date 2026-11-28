import type { NumberedResource } from "@/lib/guide/filters";
import { mapHeightFor } from "@/lib/pdf/map-layers";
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
 * Height of the map on an A4 page: short when the places (and "you are here")
 * fit on a detail map at a fixed scale, tall when they only fit on a tall one,
 * otherwise as for a city map.
 */
export function a4MapHeight(items: NumberedResource[], position?: PrintPosition | null): number {
  const positions = [
    ...items.flatMap(({ resource }) =>
      resource.lat === null || resource.lng === null ? [] : [{ lat: resource.lat, lng: resource.lng }],
    ),
    ...(position ? [position] : []),
  ];
  return mapHeightFor(positions, MAP_WIDTH, markerRadius(items.length) + 8, { short: 300, tall: 470 });
}
