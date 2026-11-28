import { SearchX } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GuideShell } from "@/components/guide/GuideShell";
import { ResourceCard } from "@/components/guide/ResourceCard";
import { filtersToQuery, hasFilters, numberGuide, parseFilters, parseView, printFilters, wantedTypes } from "@/lib/guide/filters";
import { barcelonaNow, resourceStatus, sortByOpen } from "@/lib/guide/open-now";
import { getGuide } from "@/lib/guide/queries";
import { format, getDictionary, isLocale } from "@/lib/i18n";

export async function generateMetadata({ params }: PageProps<"/[locale]/guia">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: (await getDictionary(locale)).guide.resultsHeading };
}

async function Results({ params, searchParams }: PageProps<"/[locale]/guia">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dictionary = await getDictionary(locale);
  const { guide } = dictionary;

  const query = await searchParams;
  // Printing one resource is not a filter of this list.
  const filters = { ...parseFilters(query), only: [] };
  const view = parseView(query);
  // Read after the address, so the clock is the visitor's request, not the build's.
  const now = barcelonaNow();
  const types = wantedTypes(filters);

  const [found, printed] = await Promise.all([getGuide(filters, now), getGuide(printFilters(filters))]);
  // Open places first. The numbers follow this order, on the list and on the map.
  const items = numberGuide({
    socialServices: found.socialServices,
    matches: sortByOpen(found.matches, (resource) => resourceStatus(resource, now, types)),
  });
  const total = items.length;
  const link = filtersToQuery(filters);

  return (
    <GuideShell
      locale={locale}
      dictionary={dictionary}
      filters={filters}
      items={items}
      printCount={printed.socialServices.length + printed.matches.length}
      view={view}
    >
      {/* Keyed by the selection: when filters change, React swaps this block whole
          instead of editing text in place, which a translated page cannot survive. */}
      <div key={`list-${link}`} className="flex flex-col gap-3">
        <h1 aria-live="polite" className="flex flex-wrap items-baseline gap-x-2 text-2xl font-bold">
          {total === 1 ? guide.resultsOne : format(guide.results, { count: total })}
          <span className="font-sans text-base font-normal text-muted-foreground">
            · {hasFilters(filters) ? guide.openFirst : guide.allShown}
          </span>
        </h1>
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <ResourceCard
              key={item.resource.id}
              item={item}
              // A Social Services office is judged by all it offers, not by what was searched.
              status={resourceStatus(item.resource, now, item.kind === "social" ? [] : types)}
              locale={locale}
              dictionary={dictionary}
              query={link}
            />
          ))}
        </ul>
        {found.matches.length === 0 ? (
          <p className="flex items-start gap-3 rounded-lg border-2 border-dashed border-ink bg-card p-3">
            <SearchX aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-primary" />
            <span>{guide.noResults}</span>
          </p>
        ) : null}
      </div>
    </GuideShell>
  );
}

/** The guide: resources as a list beside the map, for what a person chose. */
export default function GuidePage(props: PageProps<"/[locale]/guia">) {
  return (
    // The filters come from the address, which is only known per request.
    <Suspense fallback={<div className="min-h-dvh" />}>
      <Results {...props} />
    </Suspense>
  );
}
