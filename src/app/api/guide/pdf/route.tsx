import { renderToBuffer } from "@react-pdf/renderer";
import { cacheTag } from "next/cache";
import { GUIDE_TAG } from "@/lib/guide/cache";
import { filtersToQuery, numberGuide, parseFilters, type GuideFilters } from "@/lib/guide/filters";
import { getGuide, getServiceTypes } from "@/lib/guide/queries";
import { defaultLocale, getDictionary, isLocale, type Locale } from "@/lib/i18n";
import { GuideDocument } from "@/lib/pdf/GuideDocument";
import { createLimiter, TooBusyError } from "@/lib/pdf/limiter";

// At most three PDFs are built at once per server; up to twelve more wait up to ten seconds.
// Rendering is processor-heavy, so in practice a server works through a burst one
// after another. A per-address request limit belongs in the hosting firewall.
const runLimited = createLimiter(3, 12, 10_000);

/**
 * Builds the PDF for one language, one set of filters and one day.
 *
 * The result is cached and tagged like the guide itself, so a popular download
 * (the full guide) is built once, not on every click, and is rebuilt as soon as
 * staff validate, activate or deactivate anything. The day is part of the key,
 * so the date printed on the document is always today's.
 */
async function buildGuidePdf(locale: Locale, filters: GuideFilters, day: string, origin: string): Promise<string> {
  "use cache";
  cacheTag(GUIDE_TAG);

  const [dictionary, guide, serviceTypes] = await Promise.all([
    getDictionary(locale),
    getGuide(filters),
    getServiceTypes(),
  ]);

  const buffer = await runLimited(() =>
    renderToBuffer(
      <GuideDocument
        locale={locale}
        dictionary={dictionary}
        items={numberGuide(guide)}
        filters={filters}
        serviceTypes={serviceTypes}
        // Midday, so the date is the same in every time zone.
        generatedAt={new Date(`${day}T12:00:00Z`)}
        guideUrl={`${origin}/${locale}${filtersToQuery(filters)}`}
      />,
    ),
  );
  return buffer.toString("base64");
}

/**
 * The printable guide as a PDF, from what is published at that moment.
 * It accepts the same filters as the guide page:
 *
 *   /api/guide/pdf?locale=es&types=shower,luggage-storage&districts=ciutat-vella
 *
 * No sign-in is needed and nothing about the request is logged.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const params = Object.fromEntries(url.searchParams);
  const requested = params.locale ?? defaultLocale;
  const locale = isLocale(requested) ? requested : defaultLocale;
  // Sorted, so the same selection in a different order shares one cached file.
  const parsed = parseFilters(params);
  const filters: GuideFilters = { types: [...parsed.types].sort(), districts: [...parsed.districts].sort() };

  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host") ?? url.host;
  const protocol = request.headers.get("x-forwarded-proto") ?? url.protocol.replace(":", "");
  // SITE_URL, when set, wins: it cannot be influenced by request headers.
  const origin = process.env.SITE_URL?.replace(/\/$/, "") || `${protocol}://${host}`;
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());

  const dictionary = await getDictionary(locale);
  let pdf: Buffer;
  try {
    pdf = Buffer.from(await buildGuidePdf(locale, filters, day, origin), "base64");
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
      "Content-Disposition": `attachment; filename="${dictionary.pdf.fileName}-${day}.pdf"`,
      // Browsers and proxies must not keep a copy: the next download may differ.
      "Cache-Control": "no-store",
    },
  });
}
