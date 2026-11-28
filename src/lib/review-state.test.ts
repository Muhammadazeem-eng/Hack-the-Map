import { describe, expect, it } from "vitest";
import { ageText, monthsBetween, reviewExpired } from "./review-state";

const d = (iso: string) => new Date(`${iso}T12:00:00Z`);

describe("monthsBetween", () => {
  it("counts whole calendar months", () => {
    expect(monthsBetween(d("2026-01-31"), d("2026-02-28"))).toBe(0);
    expect(monthsBetween(d("2026-01-15"), d("2026-07-15"))).toBe(6);
    expect(monthsBetween(d("2025-11-20"), d("2026-11-19"))).toBe(11);
  });
});

describe("reviewExpired", () => {
  const now = d("2026-11-28");
  it("is expired when never reviewed", () => {
    expect(reviewExpired(null, now)).toBe(true);
  });
  it("is expired from six months on, not a day before", () => {
    expect(reviewExpired(d("2026-05-29"), now)).toBe(false);
    expect(reviewExpired(d("2026-05-28"), now)).toBe(true);
    expect(reviewExpired(d("2025-01-01"), now)).toBe(true);
  });
  it("accepts another interval", () => {
    expect(reviewExpired(d("2026-08-01"), now, 3)).toBe(true);
    expect(reviewExpired(d("2026-08-01"), now, 12)).toBe(false);
  });
});

describe("ageText", () => {
  const now = d("2026-11-28");
  it("uses days, then weeks, then months", () => {
    expect(ageText(d("2026-11-28"), now)).toBe("hoy");
    expect(ageText(d("2026-11-27"), now)).toBe("ayer");
    expect(ageText(d("2026-11-20"), now)).toBe("hace 8 días");
    expect(ageText(d("2026-11-07"), now)).toBe("hace 3 semanas");
    expect(ageText(d("2025-09-28"), now)).toBe("hace 14 meses");
  });
  it("never shows a future date as negative", () => {
    expect(ageText(d("2026-12-05"), now)).toBe("hoy");
  });
});
