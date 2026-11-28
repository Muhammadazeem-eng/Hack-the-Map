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
