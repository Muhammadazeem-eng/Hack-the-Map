import { List, Map as MapIcon } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { GuideFilterBar } from "@/components/guide/GuideFilterBar";
import type { MapPoint } from "@/components/guide/GuideMap";
import { GuideMapLoader } from "@/components/guide/GuideMapLoader";
import { cn } from "@/lib/cn";
import { filtersToQuery, type GuideFilters, type GuideView, type NumberedResource } from "@/lib/guide/filters";
import { pick, type Dictionary, type Locale } from "@/lib/i18n";

type Props = {
  locale: Locale;
  dictionary: Dictionary;
  filters: GuideFilters;
  items: NumberedResource[];
  printCount: number;
  /** The resource whose sheet is open, highlighted on the map. */
  selectedId?: string;
  /** On a phone the list and the map do not fit together; this says which one shows. Leave out to show both, stacked. */
  view?: GuideView;
  children: ReactNode;
};

/** The guide's frame: filters on top, the list or a resource sheet on the left, the map on the right. */
export function GuideShell({ locale, dictionary, filters, items, printCount, selectedId, view, children }: Props) {
  const { guide } = dictionary;
  const query = filtersToQuery({ ...filters, only: [] });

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

  const toggle = "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded px-4 text-base font-bold";

  return (
    <>
      <GuideFilterBar locale={locale} dictionary={dictionary} filters={filters} printCount={printCount} />

      {view ? (
        <nav aria-label={guide.resultsHeading} className="flex gap-1 border-b-2 border-ink bg-card p-1 lg:hidden">
          <Link
            href={`/${locale}/guia${query}`}
            scroll={false}
            aria-current={view === "list" ? "true" : undefined}
            className={cn(toggle, view === "list" ? "bg-ink text-on-ink" : "hover:bg-surface")}
          >
            <List aria-hidden="true" className="size-5" />
            {guide.viewList}
          </Link>
          <Link
            href={`/${locale}/guia${filtersToQuery({ ...filters, only: [] }, { view: "map" })}`}
            scroll={false}
            aria-current={view === "map" ? "true" : undefined}
            className={cn(toggle, view === "map" ? "bg-ink text-on-ink" : "hover:bg-surface")}
          >
            <MapIcon aria-hidden="true" className="size-5" />
            {guide.viewMap}
          </Link>
        </nav>
      ) : null}

      <div className="mx-auto grid max-w-[110rem] lg:grid-cols-[minmax(22rem,28rem)_1fr]">
        <div className={cn("min-w-0 px-4 py-5 lg:border-r-2 lg:border-ink", view === "map" && "hidden lg:block")}>{children}</div>
        <div className={cn(view === "list" && "hidden lg:block")}>
          <GuideMapLoader
            points={points}
            selectedId={selectedId}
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
            className={cn("lg:sticky lg:top-0 lg:h-dvh", view ? "h-[70dvh]" : "h-80")}
          />
        </div>
      </div>
    </>
  );
}
