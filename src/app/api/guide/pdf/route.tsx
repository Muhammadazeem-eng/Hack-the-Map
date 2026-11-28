import { renderToBuffer } from "@react-pdf/renderer";
import { cacheTag } from "next/cache";
import { GUIDE_TAG } from "@/lib/guide/cache";
import { filtersToQuery, hasFilters, numberGuide, parseFilters, printFilters, type GuideFilters } from "@/lib/guide/filters";
import { getGuide, getServiceTypes } from "@/lib/guide/queries";
import { defaultLocale, getDictionary, isLocale, type Locale } from "@/lib/i18n";
import { GuideDocument } from "@/lib/pdf/GuideDocument";
import { createLimiter, TooBusyError } from "@/lib/pdf/limiter";
import { MAP_WIDTH, mapHeight } from "@/lib/pdf/map-size";
import { boundsFor } from "@/lib/pdf/project";
import { buildSheet } from "@/lib/pdf/sheet";
import { createTileView, fetchTileImages, tilesRequested } from "@/lib/pdf/tiles";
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
 * Builds the PDF for one language, one set of filters and one day.
 *
 * The result is cached and tagged like the guide itself, so a popular download
 * (the full guide) is built once, not on every click, and is rebuilt as soon as
 * staff validate, activate or deactivate anything. The day is part of the key,
 * so the date printed on the document is always today's.
 */
async function buildGuidePdf(
  locale: Locale,
  filters: GuideFilters,
  day: string,
  origin: string,
  layout: Layout,
): Promise<string> {
  "use cache";
  cacheTag(GUIDE_TAG);

  const [dictionary, guide, serviceTypes] = await Promise.all([
    getDictionary(locale),
    getGuide(filters),
    getServiceTypes(),
  ]);

  const items = numberGuide(guide);
  // Midday, so the date is the same in every time zone.
  const generatedAt = new Date(`${day}T12:00:00Z`);
  // The address of this selection on screen. A single printed resource points to the whole guide.
  const guideUrl = `${origin}/${locale}/guia${filtersToQuery({ ...filters, only: [] })}`;

  if (layout === "sheet") {
    const sheet = await buildSheet({ locale, dictionary, items, generatedAt, guideUrl });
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
      />,
  );
  return buffer.toString("base64");
}

/**
 * The printable guide as a PDF, from what is published at that moment.
 * It accepts the same filters as the guide page:
 *
 *   /api/guide/pdf?locale=es&needs=higiene,guardar&districts=ciutat-vella&women=1
 *
 * and `only=slug` to print chosen resources. Social Services are always included.
 *
 * No sign-in is needed and nothing about the request is logged.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const params = Object.fromEntries(url.searchParams);
  const requested = params.locale ?? defaultLocale;
  const locale = isLocale(requested) ? requested : defaultLocale;
  // Sorted, and without "open now", so the same selection always shares one cached file.
  const filters = printFilters(parseFilters(params));

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const protocol = request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  // SITE_URL, when set, wins: it cannot be influenced by request headers.
  const origin = process.env.SITE_URL?.replace(/\/$/, "") || `${protocol}://${host}`;
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());

  // The whole guide goes on the large sheet. A selection is short, so it stays on A4,
  // which an office printer can handle.
  const layout: Layout = !hasFilters(filters) && params.layout !== "a4" ? "sheet" : "a4";

  const dictionary = await getDictionary(locale);
  let pdf: Buffer;
  try {
    // The limit wraps the cached function from outside. An error thrown inside a
    // cached function reaches the caller as an anonymous failure, which turned
    // "busy, try again" into a plain server error.
    pdf = Buffer.from(await runLimited(() => buildGuidePdf(locale, filters, day, origin, layout)), "base64");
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
