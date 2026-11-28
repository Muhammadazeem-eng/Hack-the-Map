import { renderToBuffer } from "@react-pdf/renderer";
import { PDFDocument } from "pdf-lib";
import { barcelonaBounds } from "@/data/districts";
import type { NumberedResource } from "@/lib/guide/filters";
import type { Dictionary, Locale } from "@/lib/i18n";
import { centreBounds, emptiestCorner, isInside } from "@/lib/pdf/inset";
import type { StreetMap } from "@/lib/pdf/PrintMap";
import { boundsFor, createProjection, type Point } from "@/lib/pdf/project";
import { ColumnsDocument, CoverDocument, MapSheetDocument, type Inset } from "@/lib/pdf/SheetDocuments";
import {
  COLUMN_HEIGHT,
  columnLeft,
  INSET_HEIGHT,
  INSET_MARGIN,
  INSET_WIDTH,
  LIST_COLUMNS,
  SHEET_COLUMNS,
  SHEET_MAP_ZOOM,
  SHEET_MARKER_RADIUS,
  SHEET_FONT_SIZES,
  SHEET_HEIGHT,
  SHEET_MARGIN,
  SHEET_WIDTH,
} from "@/lib/pdf/sheet-layout";
import { createTileView, fetchTileImages, tilesRequested } from "@/lib/pdf/tiles";
import type { PrintPosition } from "@/lib/validation/print-position";

type Options = {
  locale: Locale;
  dictionary: Dictionary;
  items: NumberedResource[];
  generatedAt: Date;
  guideUrl: string;
  /** "You are here", when the visitor chose to include it. Never stored. */
  position?: PrintPosition | null;
};

export type Sheet = {
  pdf: Uint8Array;
  /** Text size the list was set in, in points. */
  fontSize: number;
  /** True when the list did not fit one side even at the smallest size and runs onto a third page. */
  overflow: boolean;
};

/**
 * Builds the full guide as one large sheet printed on both sides, like the map
 * Arrels prints today: the list in columns with a cover panel on one side, the
 * map on the other.
 *
 * How the columns are made: the PDF library cannot flow text from one column to
 * the next, but it can flow it from page to page. So the list is first laid out
 * as a document whose pages are exactly one column wide, and those pages are
 * then placed side by side on the sheet.
 */
export async function buildSheet({ locale, dictionary, items, generatedAt, guideUrl, position }: Options): Promise<Sheet> {
  // Try text sizes from largest to smallest until the list fits its columns.
  let columns: PDFDocument | null = null;
  let fontSize = SHEET_FONT_SIZES[0];
  for (const size of SHEET_FONT_SIZES) {
    const buffer = await renderToBuffer(<ColumnsDocument items={items} locale={locale} dictionary={dictionary} size={size} />);
    columns = await PDFDocument.load(buffer);
    fontSize = size;
    if (columns.getPageCount() <= LIST_COLUMNS) break;
  }
  if (!columns) throw new Error("The sheet has no text sizes to try.");

  // The map side. By default the vector city map, which needs no network and
  // stays sharp at this size. With PRINT_MAP=tiles, a street map made of tiles.
  const places = items.flatMap(({ resource }) =>
    resource.lat === null || resource.lng === null ? [] : [{ lat: resource.lat, lng: resource.lng }],
  );
  const area = boundsFor(places, barcelonaBounds);
  let streetMap: StreetMap | null = null;
  let onSheet: (lat: number, lng: number) => Point;
  if (tilesRequested()) {
    const view = createTileView(area, SHEET_WIDTH, SHEET_HEIGHT, 1.2);
    const images = await fetchTileImages(view, 240);
    streetMap = images ? { view, images } : null;
    onSheet = view.project;
  }
  if (!streetMap) {
    // The same projection the vector map uses, scaled up to the sheet.
    const radius = SHEET_MARKER_RADIUS / SHEET_MAP_ZOOM;
    const projection = createProjection(area, SHEET_WIDTH / SHEET_MAP_ZOOM, SHEET_HEIGHT / SHEET_MAP_ZOOM, radius + 4);
    onSheet = (lat, lng) => {
      const point = projection.project(lat, lng);
      return { x: point.x * SHEET_MAP_ZOOM, y: point.y * SHEET_MAP_ZOOM };
    };
  }

  // The old town again, enlarged, in the corner of the map that hides the fewest
  // markers. Only if several places are there.
  let inset: Inset | null = null;
  const centre = centreBounds();
  const central = items.filter(({ resource }) => resource.lat !== null && resource.lng !== null && isInside(centre, resource.lat, resource.lng));
  if (central.length >= 4) {
    let insetMap: StreetMap | null = null;
    if (streetMap) {
      const insetView = createTileView(centre, INSET_WIDTH, INSET_HEIGHT);
      const insetImages = await fetchTileImages(insetView, 80);
      insetMap = insetImages ? { view: insetView, images: insetImages } : null;
    }
    const corner = emptiestCorner(
      places.map((place) => onSheet(place.lat, place.lng)),
      { width: SHEET_WIDTH, height: SHEET_HEIGHT },
      { width: INSET_WIDTH + 8, height: INSET_HEIGHT + 40 },
      INSET_MARGIN,
    );
    inset = { bounds: centre, corner, items: central, streetMap: insetMap, title: dictionary.pdf.insetTitle };
  }

  const [coverBuffer, mapBuffer] = await Promise.all([
    renderToBuffer(
      <CoverDocument
        locale={locale}
        dictionary={dictionary}
        generatedAt={generatedAt}
        guideUrl={guideUrl}
        count={items.length}
        hasStreetMap={Boolean(streetMap)}
      />,
    ),
    renderToBuffer(
      <MapSheetDocument items={items} streetMap={streetMap} inset={inset} position={position} youAreHere={dictionary.pdf.youAreHere} />,
    ),
  ]);

  const sheet = await PDFDocument.create();
  sheet.setTitle(`${dictionary.site.title} - ${dictionary.site.organisation}`);
  sheet.setAuthor(dictionary.site.organisation);
  sheet.setLanguage(locale);

  const columnPages = await sheet.embedPages(columns.getPages());
  const [coverPage] = await sheet.embedPdf(coverBuffer);
  const overflow = columnPages.length > LIST_COLUMNS;

  // Side one: the list, then the cover panel in the last column. If the list is
  // too long even at the smallest size, it continues on further pages rather
  // than being cut: nothing may be silently left out of the guide.
  const sides = Math.max(1, Math.ceil(columnPages.length / LIST_COLUMNS));
  for (let side = 0; side < sides; side += 1) {
    const page = sheet.addPage([SHEET_WIDTH, SHEET_HEIGHT]);
    const start = side * LIST_COLUMNS;
    columnPages.slice(start, start + LIST_COLUMNS).forEach((column, index) => {
      page.drawPage(column, { x: columnLeft(index), y: SHEET_MARGIN, width: column.width, height: COLUMN_HEIGHT });
    });
    if (side === 0) {
      page.drawPage(coverPage, { x: columnLeft(SHEET_COLUMNS - 1), y: SHEET_MARGIN, width: coverPage.width, height: COLUMN_HEIGHT });
    }
  }

  // Side two: the map.
  const [mapPage] = await sheet.copyPages(await PDFDocument.load(mapBuffer), [0]);
  sheet.addPage(mapPage);

  return { pdf: await sheet.save(), fontSize, overflow };
}
