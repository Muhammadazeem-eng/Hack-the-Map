import { describe, expect, it } from "vitest";
import { centreBounds, emptiestCorner, isInside } from "./inset";

describe("centreBounds", () => {
  it("covers the old town and not the rest of the city", () => {
    const bounds = centreBounds();
    expect(isInside(bounds, 41.3778, 2.1688)).toBe(true); // c/ Riereta, in the Raval
    expect(isInside(bounds, 41.3825, 2.1769)).toBe(true); // the Gothic quarter
    expect(isInside(bounds, 41.4365, 2.1735)).toBe(false); // Nou Barris
    expect(isInside(bounds, 41.334, 2.133)).toBe(false); // Zona Franca
  });

  it("is a small part of the city", () => {
    const bounds = centreBounds();
    expect(bounds.maxLat - bounds.minLat).toBeLessThan(0.04);
    expect(bounds.maxLng - bounds.minLng).toBeLessThan(0.06);
  });
});

describe("emptiestCorner", () => {
  const map = { width: 2000, height: 1600 };
  const box = { width: 700, height: 560 };

  it("prefers the bottom right when nothing is in the way", () => {
    expect(emptiestCorner([], map, box, 36)).toEqual({ left: 2000 - 700 - 36, top: 1600 - 560 - 36 });
  });

  it("moves away from a corner that has markers in it", () => {
    const corner = emptiestCorner([{ x: 1800, y: 1400 }, { x: 1700, y: 1300 }], map, box, 36);
    expect(corner).toEqual({ left: 36, top: 36 });
  });

  it("chooses the corner hiding the fewest markers when none is empty", () => {
    const markers = [
      { x: 1800, y: 1400 }, { x: 1750, y: 1350 }, // bottom right: two
      { x: 100, y: 100 }, { x: 150, y: 150 }, { x: 200, y: 200 }, // top left: three
      { x: 1800, y: 100 }, // top right: one
      { x: 100, y: 1400 }, { x: 150, y: 1450 }, // bottom left: two
    ];
    expect(emptiestCorner(markers, map, box, 36)).toEqual({ left: 2000 - 700 - 36, top: 36 });
  });
});
