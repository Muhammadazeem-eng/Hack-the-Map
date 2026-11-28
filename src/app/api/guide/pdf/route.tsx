import { renderToBuffer } from "@react-pdf/renderer";
import { cacheTag } from "next/cache";
import { GUIDE_TAG } from "@/lib/guide/cache";
import { filtersToQuery, hasFilters, numberGuide, type GuideFilters } from "@/lib/guide/filters";
import { arrangeNearby, parseRadius, RADIUS_FIELD } from "@/lib/guide/nearby";
import { getGuide, getServiceTypes } from "@/lib/guide/queries";
import { getDictionary, type Locale } from "@/lib/i18n";
import { GuideDocument } from "@/lib/pdf/GuideDocument";
import { createLimiter, TooBusyError } from "@/lib/pdf/limiter";
import { MAP_WIDTH, mapHeight } from "@/lib/pdf/map-size";
import { formFields, pdfSelection, type PdfFields } from "@/lib/pdf/pdf-request";
import { boundsFor } from "@/lib/pdf/project";
import { buildSheet } from "@/lib/pdf/sheet";
import { createTileView, fetchTileImages, tilesRequested } from "@/lib/pdf/tiles";
import { parsePrintPosition, type PrintPosition } from "@/lib/validation/print-position";
import { barcelonaBounds } from "@/data/districts";

// At most four PDFs are built at once per server; up to forty more wait up to fifteen
// seconds, and anything beyond that is told to try again. A PDF already built is
// served from the cache almost instantly, so it barely holds a place in the queue.
// A per-address request limit belongs in the hosting firewall.
const runLimited = createLimiter(4, 40, 15_000);

/**
 * "sheet" is the full guide on one large sheet printed on both sides, as Arrels
 * prints it today. "a4" is the booklet on ordinary paper, used for personalised
 * selections and available for the full guide with ?layout=a4.
 */
type Layout = "sheet" | "a4";

/**
 * Renders the PDF. Not cached by itself: downloads without a position go
 * through the cached wrapper below, and a download with the visitor's position
 * calls this directly, so the server keeps no record of where anyone was.
 */
async function renderGuidePdf(
  locale: Locale,
  filters: GuideFilters,
  day: string,
  origin: string,
  layout: Layout,
  position: PrintPosition | null,
  radiusKm: number | null = null,
): Promise<string> {
  const [dictionary, guide, serviceTypes] = await Promise.all([
    getDictionary(locale),
    getGuide(filters),
    getServiceTypes(),
  ]);

  // With a starting point, the list is nearest first and leaves out places beyond
  // the radius, numbered exactly as on the screen (arrangeNearby is shared).
  const numbered = numberGuide(guide);
  const items = position
    ? arrangeNearby(
        numbered,
        ({ resource }) => (resource.lat === null || resource.lng === null ? null : { lat: resource.lat, lng: resource.lng }),
        position,
        radiusKm,
      )
    : numbered;
  // Midday, so the date is the same in every time zone.
  const generatedAt = new Date(`${day}T12:00:00Z`);
  // The address of this selection on screen. A single printed resource points to the whole guide.
  const guideUrl = `${origin}/${locale}/guia${filtersToQuery({ ...filters, only: [] })}`;

  if (layout === "sheet") {
    const sheet = await buildSheet({ locale, dictionary, items, generatedAt, guideUrl, position });
    console.info(`Printed sheet built: list set in ${sheet.fontSize}pt.`);
    if (sheet.overflow) {
      console.warn("The full guide no longer fits one side of the printed sheet, even at the smallest text size.");
    }
    return Buffer.from(sheet.pdf).toString("base64");
  }

  // The document draws the vector city map from stored data. Only with
  // PRINT_MAP=tiles is a street map made of tiles fetched for it instead.
  const places = items.flatMap(({ resource }) =>
    resource.lat === null || resource.lng === null ? [] : [{ lat: resource.lat, lng: resource.lng }],
  );
  const view = createTileView(boundsFor(places, barcelonaBounds), MAP_WIDTH, mapHeight(items.length));
  const images = tilesRequested() ? await fetchTileImages(view) : null;
  const streetMap = images ? { view, images } : null;

  const buffer = await renderToBuffer(
    <GuideDocument
      locale={locale}
      dictionary={dictionary}
      items={items}
      streetMap={streetMap}
      filters={filters}
      serviceTypes={serviceTypes}
      generatedAt={generatedAt}
      guideUrl={guideUrl}
      position={position}
      nearby={position ? { radiusKm } : null}
    />,
  );
  return buffer.toString("base64");
}

/**
 * Builds the PDF for one language, one set of filters and one day, without a position.
 *
 * The result is cached and tagged like the guide itself, so a popular download
 * (the full guide) is built once, not on every click, and is rebuilt as soon as
 * staff validate, activate or deactivate anything. The day is part of the key,
 * so the date printed on the document is always today's.
 */
async function buildGuidePdf(locale: Locale, filters: GuideFilters, day: string, origin: string, layout: Layout): Promise<string> {
  "use cache";
  cacheTag(GUIDE_TAG);
  return renderGuidePdf(locale, filters, day, origin, layout, null);
}

/** Answers a PDF request; shared by the GET link and the POST form. */
async function respond(request: Request, fields: PdfFields, position: PrintPosition | null): Promise<Response> {
  const url = new URL(request.url);
  const { locale, filters } = pdfSelection(fields);

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const protocol = request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  // SITE_URL, when set, wins: it cannot be influenced by request headers.
  const origin = process.env.SITE_URL?.replace(/\/$/, "") || `${protocol}://${host}`;
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());

  // The whole guide goes on the large sheet. A selection is short, so it stays on A4,
  // which an office printer can handle. So does a guide with a starting point (the
  // visitor's position or the centre of the chosen districts): its map is the
  // detail map around that point, which only the A4 layout draws.
  const layout: Layout = !hasFilters(filters) && !position && fields.layout !== "a4" ? "sheet" : "a4";

  const dictionary = await getDictionary(locale);
  let pdf: Buffer;
  try {
    // The limit wraps the cached function from outside. An error thrown inside a
    // cached function reaches the caller as an anonymous failure, which turned
    // "busy, try again" into a plain server error.
    const base64 = await runLimited(() =>
      position
        ? renderGuidePdf(locale, filters, day, origin, layout, position, parseRadius(fields[RADIUS_FIELD]))
        : buildGuidePdf(locale, filters, day, origin, layout),
    );
    pdf = Buffer.from(base64, "base64");
  } catch (error) {
    if (!(error instanceof TooBusyError)) throw error;
    return new Response(dictionary.pdf.busy, {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Retry-After": "10", "Cache-Control": "no-store" },
    });
  }

  return new Response(new Uint8Array(pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${layout === "sheet" ? dictionary.pdf.sheetFileName : dictionary.pdf.fileName}-${day}.pdf"`,
      // Browsers and proxies must not keep a copy: the next download may differ.
      "Cache-Control": "no-store",
    },
  });
}

/**
 * The printable guide as a PDF, from what is published at that moment.
 * It accepts the same filters as the guide page:
 *
 *   /api/guide/pdf?locale=es&types=shower,luggage-storage&districts=ciutat-vella
 *
 * No sign-in is needed and nothing about the request is logged. A position in
 * the address is ignored: it is only accepted in a POST body, never in a URL
 * that hosting logs keep.
 */
export async function GET(request: Request) {
  return respond(request, Object.fromEntries(new URL(request.url).searchParams), null);
}

/**
 * The same PDF from the download form, which may carry the visitor's position
 * (`lat`, `lng`, already rounded) when they chose to include it. With a valid
 * position the map shows "you are here" and the file is built outside the
 * cache. The position is never logged or stored. Without one, or with an
 * invalid one, this is exactly the GET download.
 */
export async function POST(request: Request) {
  let fields: PdfFields = {};
  try {
    fields = formFields(await request.formData());
  } catch {
    // Not a form: answer with the usual PDF rather than an error.
  }
  return respond(request, fields, parsePrintPosition(fields));
}
