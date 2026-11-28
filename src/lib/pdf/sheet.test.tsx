import { PDFDocument } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import es from "@/i18n/es.json";
import type { NumberedResource } from "@/lib/guide/filters";

// No network in tests: without tiles the sheet draws the outline map.
vi.mock("@/lib/pdf/tiles", async (original) => ({
  ...(await original<typeof import("@/lib/pdf/tiles")>()),
  fetchTileImages: async () => null,
}));

const { buildSheet } = await import("./sheet");
const { SHEET_FONT_SIZES, SHEET_HEIGHT, SHEET_WIDTH } = await import("./sheet-layout");

function resource(n: number): NumberedResource {
  return {
    number: n,
    kind: n <= 3 ? "social" : "match",
    resource: {
      id: `r${n}`,
      slug: `recurso-${n}`,
      name: `Recurso de ejemplo ${n}`,
      address: `c/ de prueba, ${n}`,
      postalCode: "08001",
      district: "ciutat-vella",
      lat: 41.372 + (n % 10) * 0.002,
      lng: 2.165 + (n % 7) * 0.003,
      phone: null,
      email: null,
      website: null,
      howToGetThere: { es: "Metro L3 Liceu" },
      notes: null,
      lastReviewedAt: null,
      services: [1, 2, 3].map((s) => ({
        id: `r${n}-s${s}`,
        type: { slug: n <= 3 ? "social-services" : "shower", name: { es: "Duchas" }, icon: "ShowerHead", alwaysVisible: n <= 3 },
        description: { es: "Servicio de ejemplo." },
        hours: [1, 2, 3, 4, 5].map((weekday) => ({ weekday, opens: "09:00", closes: "12:00" })),
        hoursNote: null,
        accessConditions: { es: "Para personas con dificultad para acceder a los servicios municipales." },
        requiresAppointment: true,
        appointmentInfo: { es: "Hay que ir el lunes a las 9 h." },
        womenSpecific: "none" as const,
        womenInfo: null,
        petsPolicy: "allowed" as const,
      })),
    },
  };
}

const build = (count: number) =>
  buildSheet({
    locale: "es",
    dictionary: es,
    items: Array.from({ length: count }, (_, index) => resource(index + 1)),
    generatedAt: new Date("2026-11-28T12:00:00Z"),
    guideUrl: "https://example.org/es",
  });

describe("printed sheet", () => {
  it("is exactly two pages of the sheet size: the list and the map", async () => {
    const sheet = await build(58);
    const pdf = await PDFDocument.load(sheet.pdf);
    expect(pdf.getPageCount()).toBe(2);
    for (const page of pdf.getPages()) {
      expect(page.getWidth()).toBe(SHEET_WIDTH);
      expect(page.getHeight()).toBe(SHEET_HEIGHT);
    }
    expect(sheet.overflow).toBe(false);
  }, 60_000);

  it("uses larger text when there is less to print", async () => {
    const few = await build(12);
    const many = await build(120);
    expect(few.fontSize).toBe(SHEET_FONT_SIZES[0]);
    expect(many.fontSize).toBeLessThan(few.fontSize);
    expect((await PDFDocument.load(many.pdf)).getPageCount()).toBe(2);
  }, 120_000);

  it("adds a page instead of dropping resources when the list cannot fit", async () => {
    const sheet = await build(700);
    expect(sheet.overflow).toBe(true);
    expect(sheet.fontSize).toBe(SHEET_FONT_SIZES[SHEET_FONT_SIZES.length - 1]);
    expect((await PDFDocument.load(sheet.pdf)).getPageCount()).toBeGreaterThan(2);
  }, 240_000);

  it("still builds with nothing to list", async () => {
    const sheet = await build(0);
    expect((await PDFDocument.load(sheet.pdf)).getPageCount()).toBe(2);
  }, 60_000);
});
