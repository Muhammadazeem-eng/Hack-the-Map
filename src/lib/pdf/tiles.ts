import type { Bounds, Point } from "@/lib/pdf/project";

/**
 * A real street map for the printed guide, built from the same kind of map
 * tiles the interactive guide shows: small square pictures laid side by side.
 * This file works out which tiles cover an area and where each one goes, and
 * fetches them. Drawing is done in PrintMap.tsx.
 */

/** Tiles are 256 pixels square at every zoom level. */
const TILE = 256;
const MIN_ZOOM = 10;
const MAX_ZOOM = 17;
/**
 * Tiles are drawn at 50% to 100% of their natural size, never enlarged. That
 * keeps the printed map sharp (72 to 144 dots per inch) with readable names.
 */
const MAX_SCALE = 1;

/** Position of a place on the whole-world map at a zoom level, in pixels (Web Mercator). */
export function worldPixel(lat: number, lng: number, zoom: number): Point {
  const size = TILE * 2 ** zoom;
  const sin = Math.sin((lat * Math.PI) / 180);
  return {
    x: ((lng + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

export type PlacedTile = { key: string; z: number; x: number; y: number; left: number; top: number; size: number };

export type TileView = {
  zoom: number;
  width: number;
  height: number;
  tiles: PlacedTile[];
  /** Where a place falls inside the drawing, in points from its top-left corner. */
  project: (lat: number, lng: number) => Point;
};

/** Chooses a zoom level and the tiles that fill a drawing of the given size around an area. */
export function createTileView(bounds: Bounds, width: number, height: number, maxScale = MAX_SCALE): TileView {
  const a = worldPixel(bounds.maxLat, bounds.minLng, 0);
  const b = worldPixel(bounds.minLat, bounds.maxLng, 0);
  const fit = Math.min(width / Math.max(b.x - a.x, 1e-9), height / Math.max(b.y - a.y, 1e-9));

  const exactZoom = Math.log2(fit);
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.ceil(exactZoom - Math.log2(maxScale))));
  const scale = Math.min(maxScale, fit / 2 ** zoom);

  const topLeft = worldPixel(bounds.maxLat, bounds.minLng, zoom);
  const bottomRight = worldPixel(bounds.minLat, bounds.maxLng, zoom);
  const originX = (topLeft.x + bottomRight.x) / 2 - width / (2 * scale);
  const originY = (topLeft.y + bottomRight.y) / 2 - height / (2 * scale);

  const tiles: PlacedTile[] = [];
  const lastX = Math.floor((originX + width / scale) / TILE);
  const lastY = Math.floor((originY + height / scale) / TILE);
  const limit = 2 ** zoom;
  for (let x = Math.floor(originX / TILE); x <= lastX; x += 1) {
    for (let y = Math.floor(originY / TILE); y <= lastY; y += 1) {
      if (x < 0 || y < 0 || x >= limit || y >= limit) continue;
      tiles.push({
        key: `${zoom}/${x}/${y}`,
        z: zoom,
        x,
        y,
        left: (x * TILE - originX) * scale,
        top: (y * TILE - originY) * scale,
        // Half a point of overlap hides hairline gaps between neighbouring tiles.
        size: TILE * scale + 0.5,
      });
    }
  }

  return {
    zoom,
    width,
    height,
    tiles,
    project: (lat, lng) => {
      const point = worldPixel(lat, lng, zoom);
      return { x: (point.x - originX) * scale, y: (point.y - originY) * scale };
    },
  };
}

/**
 * Whether the printed map should be made of street map tiles. The default is
 * the vector map drawn from stored data; set PRINT_MAP=tiles to switch.
 */
export function tilesRequested(): boolean {
  return process.env.PRINT_MAP === "tiles";
}

/** Each tile as a data address the PDF library can embed, keyed like PlacedTile.key. */
export type TileImages = Record<string, string>;

const DEFAULT_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const TIMEOUT_MS = 6000;
const KEEP = 400;
const PARALLEL = 8;

// Tiles already fetched by this server, so the same streets are not downloaded twice.
const remembered = new Map<string, string>();

// Requests in progress, so two PDFs built at the same moment share one download per tile.
const inProgress = new Map<string, Promise<string | null>>();

function fetchTile(tile: PlacedTile): Promise<string | null> {
  const known = remembered.get(tile.key);
  if (known) return Promise.resolve(known);
  const running = inProgress.get(tile.key);
  if (running) return running;
  const request = downloadTile(tile).finally(() => inProgress.delete(tile.key));
  inProgress.set(tile.key, request);
  return request;
}

async function downloadTile(tile: PlacedTile): Promise<string | null> {

  const template = process.env.MAP_TILE_URL || DEFAULT_TILE_URL;
  const url = template.replace("{z}", String(tile.z)).replace("{x}", String(tile.x)).replace("{y}", String(tile.y));
  try {
    const response = await fetch(url, {
      // Tile servers ask automated clients to say what they are.
      headers: { "User-Agent": "street-guide-pdf/1.0", Accept: "image/png" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok || !(response.headers.get("content-type") ?? "").startsWith("image/png")) return null;
    const data = Buffer.from(await response.arrayBuffer());
    if (data.length < 100) return null;

    const image = `data:image/png;base64,${data.toString("base64")}`;
    if (remembered.size >= KEEP) remembered.delete(remembered.keys().next().value as string);
    remembered.set(tile.key, image);
    return image;
  } catch {
    return null;
  }
}

/**
 * Fetches every tile of a view. Returns null if any is missing: a map with a
 * hole in it is worse than the outline map the PDF falls back to.
 */
export async function fetchTileImages(view: TileView, maxTiles = 60): Promise<TileImages | null> {
  if (view.tiles.length === 0 || view.tiles.length > maxTiles) return null;

  // A few at a time: tile servers ask clients not to open many connections at once.
  const images: Array<string | null> = [];
  for (let start = 0; start < view.tiles.length; start += PARALLEL) {
    const batch = await Promise.all(view.tiles.slice(start, start + PARALLEL).map(fetchTile));
    if (batch.includes(null)) return null;
    images.push(...batch);
  }
  const result: TileImages = {};
  for (let index = 0; index < view.tiles.length; index += 1) {
    const image = images[index];
    if (!image) return null;
    result[view.tiles[index].key] = image;
  }
  return result;
}
