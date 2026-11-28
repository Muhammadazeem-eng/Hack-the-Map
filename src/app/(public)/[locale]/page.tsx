import { DoorOpen, List, Map as MapIcon, MapPin, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DistrictPosition } from "@/components/guide/DistrictPosition";
import { FilterBar } from "@/components/guide/FilterBar";
import type { MapPoint } from "@/components/guide/GuideMap";
import { GuideMapLoader } from "@/components/guide/GuideMapLoader";
import { PdfDownload } from "@/components/guide/PdfDownload";
import { ResourceList } from "@/components/guide/ResourceList";
import { cn } from "@/lib/cn";
import { filtersToQuery, hasFilters, numberGuide, parseFilters, parseView } from "@/lib/guide/filters";
import { getGuide, getServiceTypes } from "@/lib/guide/queries";
import { format, getDictionary, isLocale, pick, type Dictionary, type Locale } from "@/lib/i18n";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

async function GuideContent({
  locale,
  dictionary,
  searchParams,
}: {
  locale: Locale;
  dictionary: Dictionary;
  searchParams: SearchParams;
}) {
  const params = await searchParams;
  const filters = parseFilters(params);
  const view = parseView(params);
  const { guide } = dictionary;

  const [data, serviceTypes] = await Promise.all([getGuide(filters), getServiceTypes()]);
  const items = numberGuide(data);
  const query = filtersToQuery(filters);

  const points: MapPoint[] = items.flatMap(({ number, kind, resource }) =>
    resource.lat === null || resource.lng === null
      ? []
      : [
          {
            id: resource.id,
            number,
            kind,
            name: resource.name,
            address: resource.address,
            lat: resource.lat,
            lng: resource.lng,
            href: `/${locale}/resource/${resource.slug}${query}`,
            services: [...new Set(resource.services.map((service) => pick(service.type.name, locale)))],
          },
        ],
  );

  const total = items.length;
  const toggleLink = "inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-base transition-colors duration-150";

  return (
    <div className="flex flex-col gap-8">
      <FilterBar locale={locale} dictionary={dictionary} filters={filters} view={view} serviceTypes={serviceTypes} />
      <DistrictPosition districts={filters.districts} />

      {/* Keyed by the selection: when filters change, React swaps these blocks whole
          instead of editing text in place, which a translated page cannot survive. */}
      <div key={`bar-${query}-${view}`} className="flex flex-wrap items-center justify-between gap-4 border-t border-border-soft pt-6">
        <div>
          <h2 className="text-2xl font-bold md:text-3xl">{guide.resultsHeading}</h2>
          <p aria-live="polite" className="text-muted-foreground">
            {total === 1 ? guide.resultsOne : format(guide.results, { count: total })}
            {hasFilters(filters) ? "" : `. ${guide.allShown}`}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {/* On phones only one of the two fits. From a wide screen both are shown. */}
          <nav aria-label={guide.resultsHeading} className="flex rounded-full border border-border bg-card p-1 lg:hidden">
            <Link
              href={`/${locale}${filtersToQuery(filters)}#results`}
              scroll={false}
              aria-current={view === "list" ? "true" : undefined}
              className={cn(toggleLink, view === "list" ? "bg-primary font-bold text-on-primary" : "hover:bg-surface")}
            >
              <List aria-hidden="true" className="size-5" />
              {guide.viewList}
            </Link>
            <Link
              href={`/${locale}${filtersToQuery(filters, { view: "map" })}#results`}
              scroll={false}
              aria-current={view === "map" ? "true" : undefined}
              className={cn(toggleLink, view === "map" ? "bg-primary font-bold text-on-primary" : "hover:bg-surface")}
            >
              <MapIcon aria-hidden="true" className="size-5" />
              {guide.viewMap}
            </Link>
          </nav>
          <PdfDownload
            href={`/api/guide/pdf${filtersToQuery(filters, { locale })}`}
            fields={{ locale, types: filters.types.join(","), districts: filters.districts.join(",") }}
            label={hasFilters(filters) ? guide.downloadSelection : guide.downloadAll}
            hint={hasFilters(filters) ? guide.downloadHint : guide.downloadSheetHint}
            includeLabel={guide.includeMyPosition}
            a4={
              hasFilters(filters)
                ? undefined
                : { href: `/api/guide/pdf${filtersToQuery(filters, { locale, layout: "a4" })}`, label: guide.downloadA4 }
            }
          />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div key={`list-${query}`} className={cn(view === "map" && "hidden lg:block")}>
          <ResourceList items={items} locale={locale} dictionary={dictionary} query={query} />
        </div>
        <div className={cn(view === "list" && "hidden lg:block")}>
          <GuideMapLoader
            points={points}
            label={guide.mapHeading}
            detailsLabel={guide.seeDetails}
            locate={{
              button: guide.showMyLocation,
              marker: guide.youAreHere,
              setOnMap: guide.setOnMap,
              usePoint: guide.usePoint,
              cancel: guide.cancelSetOnMap,
              pickHint: guide.setOnMapHint,
            }}
            className="h-[70vh] lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)]"
          />
        </div>
      </div>
    </div>
  );
}

export default async function GuidePage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: SearchParams;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dictionary = await getDictionary(locale);
  const { site, guide } = dictionary;

  const highlights = [
    { icon: DoorOpen, text: guide.noReferral },
    { icon: ShieldCheck, text: guide.validated },
    { icon: MapPin, text: guide.districtsCount },
  ];

  return (
    <>
      <section className="hero-band border-b border-border-soft">
        <div className="mx-auto flex max-w-6xl flex-col gap-5 px-4 py-8 md:py-12">
          <p className="text-base font-bold uppercase tracking-wide text-primary">{site.tagline}</p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight text-foreground md:text-5xl">{guide.heading}</h1>
          <p className="max-w-2xl text-xl text-foreground">{site.directAccess}</p>
          <ul className="flex flex-wrap gap-3">
            {highlights.map(({ icon: Icon, text }) => (
              <li
                key={text}
                className="inline-flex items-center gap-2 rounded-full border border-cardboard bg-card px-4 py-2 text-base font-bold"
              >
                <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
                {text}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div id="results" className="mx-auto max-w-6xl scroll-mt-4 px-4 py-8">
        {/* The filters come from the address, which is only known per request. */}
        <Suspense fallback={<div className="h-96 rounded-2xl border border-border-soft bg-card" />}>
          <GuideContent locale={locale} dictionary={dictionary} searchParams={searchParams} />
        </Suspense>
      </div>
    </>
  );
}
