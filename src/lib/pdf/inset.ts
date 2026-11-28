import { districtOutlines } from "@/data/district-outlines";
import type { Bounds, Point } from "@/lib/pdf/project";

/**
 * The old town, where most resources are and markers crowd each other on a
 * city-wide map. The printed sheet shows this area again, enlarged.
 */
export function centreBounds(): Bounds {
  const points = districtOutlines["ciutat-vella"].flat();
  const lngs = points.map(([lng]) => lng);
  const lats = points.map(([, lat]) => lat);
  // The harbour moles reach far out to sea; keep to the built-up part.
  return {
    minLat: Math.max(Math.min(...lats), 41.368),
    maxLat: Math.max(...lats),
    minLng: Math.min(...lngs) - 0.004,
    maxLng: Math.min(Math.max(...lngs), 2.196),
  };
}

export function isInside(bounds: Bounds, lat: number, lng: number): boolean {
  return lat >= bounds.minLat && lat <= bounds.maxLat && lng >= bounds.minLng && lng <= bounds.maxLng;
}

export type Corner = { left: number; top: number };

/**
 * Picks the corner of the map where a box of the given size hides the fewest
 * markers. On a map of Barcelona that is normally the sea or the hills.
 */
export function emptiestCorner(
  markers: Point[],
  map: { width: number; height: number },
  box: { width: number; height: number },
  margin: number,
): Corner {
  const corners: Corner[] = [
    { left: map.width - box.width - margin, top: map.height - box.height - margin },
    { left: margin, top: margin },
    { left: map.width - box.width - margin, top: margin },
    { left: margin, top: map.height - box.height - margin },
  ];
  const pad = 30;
  const hidden = (corner: Corner) =>
    markers.filter(
      (point) =>
        point.x > corner.left - pad &&
        point.x < corner.left + box.width + pad &&
        point.y > corner.top - pad &&
        point.y < corner.top + box.height + pad,
    ).length;
  // Earlier corners win ties, so the choice is stable.
  return corners.reduce((best, corner) => (hidden(corner) < hidden(best) ? corner : best));
}
