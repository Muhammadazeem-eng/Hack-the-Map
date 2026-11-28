import { describe, expect, it } from "vitest";
import { qrShape } from "./qr";

/** Rebuilds the grid of dark modules from the path. */
function grid({ size, path }: { size: number; path: string }): boolean[][] {
  const cells = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  for (const [, x, y, width] of path.matchAll(/M(\d+) (\d+)h(\d+)v1h-\d+z/g)) {
    for (let i = 0; i < Number(width); i += 1) cells[Number(y)][Number(x) + i] = true;
  }
  return cells;
}

describe("qrShape", () => {
  const shape = qrShape("https://hack-the-map.vercel.app/es/guia");

  it("is a square of a valid QR size", () => {
    expect((shape.size - 17) % 4).toBe(0);
    expect(shape.size).toBeGreaterThanOrEqual(21);
  });

  it("draws the three finder patterns a phone looks for", () => {
    const cells = grid(shape);
    const finder = (top: number, left: number) => {
      for (let i = 0; i < 7; i += 1) {
        // The outer ring is dark, the ring inside it light, the centre dark.
        if (!cells[top][left + i] || !cells[top + 6][left + i] || !cells[top + i][left] || !cells[top + i][left + 6]) return false;
      }
      return !cells[top + 1][left + 1] && cells[top + 3][left + 3];
    };
    expect(finder(0, 0)).toBe(true);
    expect(finder(0, shape.size - 7)).toBe(true);
    expect(finder(shape.size - 7, 0)).toBe(true);
  });

  it("stays inside the square", () => {
    for (const [, x, y, width] of shape.path.matchAll(/M(\d+) (\d+)h(\d+)/g)) {
      expect(Number(x) + Number(width)).toBeLessThanOrEqual(shape.size);
      expect(Number(y)).toBeLessThan(shape.size);
    }
  });

  it("changes with the address and grows for a longer one", () => {
    const other = qrShape("https://hack-the-map.vercel.app/ca/guia");
    expect(other.path).not.toBe(shape.path);
    const long = qrShape("https://hack-the-map.vercel.app/es/guia?needs=higiene,comer,guardar&districts=ciutat-vella&women=1&pets=1");
    expect(long.size).toBeGreaterThan(shape.size);
  });
});
