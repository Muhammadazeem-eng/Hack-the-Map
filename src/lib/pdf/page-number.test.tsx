import { renderToBuffer } from "@react-pdf/renderer";
import { describe, expect, it } from "vitest";
import es from "@/i18n/es.json";
import type { NumberedResource } from "@/lib/guide/filters";
import { barcelonaBounds } from "@/data/districts";
import { GuideDocument } from "./GuideDocument";
import { MAP_WIDTH, mapHeight } from "./map-size";
import { createTileView } from "./tiles";
import { styles } from "./styles";

/**
 * Guards against two faults in @react-pdf/renderer 4.9 with dynamic page numbers:
 * - anchored to the bottom of the page, rendering throws "unsupported number"
 *   once a document reaches about eleven pages;
 * - given a fixed height, the number is silently not drawn at all.
 * The page number is therefore positioned from the top, with no height. These
 * tests render documents short and long enough to cross the failing point, and
 * pin the placement so nobody reintroduces either fault by tidying the style.
 */

function resource(n: number): NumberedResource {
  return {
    number: n,
    kind: n <= 2 ? "social" : "match",
    resource: {
      id: `r${n}`,
      slug: `recurso-${n}`,
      name: `Recurso de ejemplo ${n}`,
      address: `c/ de prueba, ${n}`,
      postalCode: "08001",
      district: "ciutat-vella",
      lat: 41.37 + (n % 10) * 0.004,
      lng: 2.15 + (n % 7) * 0.006,
      phone: "934 000 000",
      email: null,
      website: null,
      howToGetThere: { es: "Metro L3 Liceu" },
      notes: null,
      lastReviewedAt: null,
      services: [1, 2, 3].map((s) => ({
        id: `r${n}-s${s}`,
        type: { slug: n <= 2 ? "social-services" : "shower", name: { es: "Duchas" }, icon: "ShowerHead", alwaysVisible: n <= 2 },
        description: { es: "Servicio de ejemplo." },
        hours: [1, 2, 3, 4, 5].map((weekday) => ({ weekday, opens: "09:00", closes: "12:00" })),
        hoursNote: null,
        accessConditions: { es: "Para personas con dificultad para acceder a los servicios municipales." },
        requiresAppointment: false,
        appointmentInfo: null,
        womenSpecific: "none" as const,
        womenInfo: null,
        petsPolicy: "allowed" as const,
      })),
    },
  };
}

// The smallest valid PNG: one transparent pixel, standing in for a map tile.
const PIXEL = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==";

async function render(count: number, withStreetMap = false) {
  const items = Array.from({ length: count }, (_, index) => resource(index + 1));
  const view = createTileView(barcelonaBounds, MAP_WIDTH, mapHeight(count));
  const streetMap = withStreetMap ? { view, images: Object.fromEntries(view.tiles.map((tile) => [tile.key, PIXEL])) } : null;
  const buffer = await renderToBuffer(
    <GuideDocument
      streetMap={streetMap}
      locale="es"
      dictionary={es}
      items={items}
      filters={{ types: [], districts: [] }}
      serviceTypes={[]}
      generatedAt={new Date("2026-11-28T12:00:00Z")}
      guideUrl="https://example.org/es"
    />,
  );
  // Each page of the file is one "/Type /Page" object.
  const pages = (buffer.toString("latin1").match(/\/Type \/Page\b(?!s)/g) ?? []).length;
  return { buffer, pages };
}

describe("page number placement", () => {
  it("is positioned from the top, never from the bottom, and has no fixed height", () => {
    const style = styles.pageNumber as Record<string, unknown>;
    expect(style.position).toBe("absolute");
    expect(typeof style.top).toBe("number");
    expect(style).not.toHaveProperty("bottom");
    expect(style).not.toHaveProperty("height");
    // Inside an A4 page (841.89pt), below the content area.
    expect(style.top).toBeGreaterThan(780);
    expect(style.top).toBeLessThan(830);
  });
});

describe("printable guide with page numbers", () => {
  it("renders an empty selection", async () => {
    const { buffer, pages } = await render(0);
    expect(buffer.subarray(0, 4).toString()).toBe("%PDF");
    expect(pages).toBe(1);
  });

  it("renders with a street map made of tiles, short and long", async () => {
    expect((await render(8, true)).pages).toBeGreaterThanOrEqual(2);
    expect((await render(60, true)).pages).toBeGreaterThan(11);
  }, 30_000);

  it("renders a short personalised guide", async () => {
    const { pages } = await render(8);
    expect(pages).toBeGreaterThanOrEqual(2);
    expect(pages).toBeLessThan(10);
  });

  it("renders a guide of more than eleven pages, where the library used to fail", async () => {
    const { pages } = await render(60);
    expect(pages).toBeGreaterThan(11);
  }, 30_000);

  it("renders a guide several times longer than today's", async () => {
    const { pages } = await render(240);
    expect(pages).toBeGreaterThan(40);
  }, 60_000);
});
