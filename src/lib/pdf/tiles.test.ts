import { describe, expect, it } from "vitest";
import { boundsFor } from "./project";
import { createTileView, worldPixel } from "./tiles";

const city = { minLat: 41.31, maxLat: 41.47, minLng: 2.05, maxLng: 2.23 };

describe("worldPixel", () => {
  it("puts the equator and the prime meridian at the centre of the world", () => {
    expect(worldPixel(0, 0, 0)).toEqual({ x: 128, y: 128 });
  });

  it("finds the right tile for Plaça de Catalunya", () => {
    // Checked against the tile openstreetmap.org serves for this spot: 14/8290/6119.
    const point = worldPixel(41.387, 2.17, 14);
    expect(Math.floor(point.x / 256)).toBe(8290);
    expect(Math.floor(point.y / 256)).toBe(6119);
  });

  it("doubles with every zoom level", () => {
    const a = worldPixel(41.39, 2.17, 12);
    const b = worldPixel(41.39, 2.17, 13);
    expect(b.x).toBeCloseTo(a.x * 2, 6);
    expect(b.y).toBeCloseTo(a.y * 2, 6);
  });
});

describe("createTileView", () => {
  it("covers the whole drawing with tiles, with no gaps", () => {
    for (const [width, height, bounds] of [
      [521, 300, boundsFor([{ lat: 41.38, lng: 2.17 }], city)],
      [521, 300, boundsFor([{ lat: 41.36, lng: 2.1 }, { lat: 41.44, lng: 2.2 }], city)],
      [521, 520, city],
    ] as const) {
      const view = createTileView(bounds, width, height);
      const left = Math.min(...view.tiles.map((t) => t.left));
      const top = Math.min(...view.tiles.map((t) => t.top));
      const right = Math.max(...view.tiles.map((t) => t.left + t.size));
      const bottom = Math.max(...view.tiles.map((t) => t.top + t.size));
      expect(left).toBeLessThanOrEqual(0);
      expect(top).toBeLessThanOrEqual(0);
      expect(right).toBeGreaterThanOrEqual(width);
      expect(bottom).toBeGreaterThanOrEqual(height);
      // Columns and rows are complete.
      const columns = new Set(view.tiles.map((t) => t.x)).size;
      const rows = new Set(view.tiles.map((t) => t.y)).size;
      expect(view.tiles).toHaveLength(columns * rows);
    }
  });

  it("keeps every place of the area inside the drawing", () => {
    const places = [{ lat: 41.36, lng: 2.1 }, { lat: 41.44, lng: 2.2 }, { lat: 41.4, lng: 2.15 }];
    const view = createTileView(boundsFor(places, city), 521, 300);
    for (const place of places) {
      const { x, y } = view.project(place.lat, place.lng);
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(521);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(300);
    }
  });

  it("puts the middle of the area in the middle of the drawing, north up", () => {
    const view = createTileView(city, 500, 400);
    const north = view.project(41.46, 2.14);
    const south = view.project(41.32, 2.14);
    expect(north.y).toBeLessThan(south.y);
    const centre = view.project(41.39, 2.14);
    expect(centre.x).toBeGreaterThan(200);
    expect(centre.x).toBeLessThan(300);
  });

  it("zooms in for a small area and out for the whole city, within the allowed range", () => {
    const near = createTileView(boundsFor([{ lat: 41.38, lng: 2.17 }], city), 521, 300);
    const far = createTileView(city, 521, 520);
    expect(near.zoom).toBeGreaterThan(far.zoom);
    expect(far.zoom).toBeGreaterThanOrEqual(10);
    expect(near.zoom).toBeLessThanOrEqual(17);
  });

  it("uses a modest number of tiles", () => {
    expect(createTileView(city, 521, 520).tiles.length).toBeLessThanOrEqual(30);
    expect(createTileView(boundsFor([{ lat: 41.38, lng: 2.17 }], city), 521, 300).tiles.length).toBeLessThanOrEqual(20);
  });

  it("places tiles of one size edge to edge", () => {
    const view = createTileView(city, 521, 520);
    const sizes = new Set(view.tiles.map((t) => t.size.toFixed(4)));
    expect(sizes.size).toBe(1);
    const xs = [...new Set(view.tiles.map((t) => t.left))].sort((a, b) => a - b);
    for (let i = 1; i < xs.length; i += 1) expect(xs[i] - xs[i - 1]).toBeCloseTo(view.tiles[0].size - 0.5, 4);
  });
});
