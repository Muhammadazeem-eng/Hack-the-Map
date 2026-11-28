/**
 * Geometry for the printed map: turning latitude and longitude into positions
 * on the page, and keeping numbered markers from sitting on top of each other.
 * Pure functions, no drawing.
 */

export type Bounds = { minLat: number; maxLat: number; minLng: number; maxLng: number };
export type Point = { x: number; y: number };
export type Projection = { project: (lat: number, lng: number) => Point; width: number; height: number };

/** A flat projection that is accurate enough for one city. North is up. */
export function createProjection(bounds: Bounds, width: number, height: number, padding = 0): Projection {
  // One degree of longitude is shorter than one of latitude this far north.
  const stretch = Math.cos((((bounds.minLat + bounds.maxLat) / 2) * Math.PI) / 180);
  const spanX = Math.max((bounds.maxLng - bounds.minLng) * stretch, 1e-9);
  const spanY = Math.max(bounds.maxLat - bounds.minLat, 1e-9);
  const scale = Math.min((width - 2 * padding) / spanX, (height - 2 * padding) / spanY);
  const offsetX = (width - spanX * scale) / 2;
  const offsetY = (height - spanY * scale) / 2;
  return {
    width,
    height,
    project: (lat, lng) => ({
      x: offsetX + (lng - bounds.minLng) * stretch * scale,
      y: offsetY + (bounds.maxLat - lat) * scale,
    }),
  };
}

/**
 * The area to draw: the places themselves with a margin, never tighter than
 * about 3 km, so a personalised guide zooms in on the right part of the city.
 * With no places, the whole city.
 */
export function boundsFor(places: Array<{ lat: number; lng: number }>, city: Bounds): Bounds {
  if (places.length === 0) return city;
  const lats = places.map((place) => place.lat);
  const lngs = places.map((place) => place.lng);
  let minLat = Math.min(...lats);
  let maxLat = Math.max(...lats);
  let minLng = Math.min(...lngs);
  let maxLng = Math.max(...lngs);

  const MIN_SPAN_LAT = 0.03;
  const MIN_SPAN_LNG = 0.04;
  const grow = (min: number, max: number, least: number): [number, number] => {
    const span = Math.max(max - min, least) * 1.2;
    const middle = (min + max) / 2;
    return [middle - span / 2, middle + span / 2];
  };
  [minLat, maxLat] = grow(minLat, maxLat, MIN_SPAN_LAT);
  [minLng, maxLng] = grow(minLng, maxLng, MIN_SPAN_LNG);
  return { minLat, maxLat, minLng, maxLng };
}

export type Marker<T> = { item: T; anchor: Point; position: Point };

/**
 * Moves overlapping markers apart. Each marker keeps its true spot as `anchor`,
 * so a thin line can be drawn back to it. Markers stay inside the drawing area.
 */
export function spreadMarkers<T>(
  items: Array<{ item: T; point: Point }>,
  minDistance: number,
  area: { width: number; height: number },
  iterations = 60,
): Marker<T>[] {
  const markers = items.map(({ item, point }) => ({ item, anchor: point, position: { ...point } }));
  const edge = minDistance / 2;

  for (let round = 0; round < iterations; round += 1) {
    let moved = false;
    for (let i = 0; i < markers.length; i += 1) {
      for (let j = i + 1; j < markers.length; j += 1) {
        const a = markers[i].position;
        const b = markers[j].position;
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let distance = Math.hypot(dx, dy);
        if (distance >= minDistance) continue;
        if (distance < 0.01) {
          // Same spot: push apart in a direction that depends on the pair, not at random.
          const angle = ((i * 7 + j * 13) % 12) * (Math.PI / 6);
          dx = Math.cos(angle);
          dy = Math.sin(angle);
          distance = 1;
        }
        const push = (minDistance - distance) / 2;
        a.x -= (dx / distance) * push;
        a.y -= (dy / distance) * push;
        b.x += (dx / distance) * push;
        b.y += (dy / distance) * push;
        moved = true;
      }
    }
    for (const marker of markers) {
      marker.position.x = Math.min(Math.max(marker.position.x, edge), area.width - edge);
      marker.position.y = Math.min(Math.max(marker.position.y, edge), area.height - edge);
    }
    if (!moved) break;
  }
  return markers;
}

/** An SVG path for a ring of [longitude, latitude] points. */
export function ringToPath(ring: ReadonlyArray<readonly [number, number]>, projection: Projection): string {
  return (
    ring
      .map(([lng, lat], index) => {
        const { x, y } = projection.project(lat, lng);
        return `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(" ") + " Z"
  );
}
