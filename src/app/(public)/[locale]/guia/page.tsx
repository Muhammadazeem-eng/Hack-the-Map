import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { GuideShell } from "@/components/guide/GuideShell";
import { NearbyList } from "@/components/guide/NearbyList";
import { filtersToQuery, hasFilters, numberGuide, parseFilters, parseView, printFilters, wantedTypes } from "@/lib/guide/filters";
import { barcelonaNow, resourceStatus, sortByOpen } from "@/lib/guide/open-now";
import { getGuide } from "@/lib/guide/queries";
import { getDictionary, isLocale } from "@/lib/i18n";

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
      <div key={`list-${link}`}>
        <NearbyList
          items={items}
          // A Social Services office is judged by all it offers, not by what was searched.
          statuses={Object.fromEntries(
            items.map((item) => [item.resource.id, resourceStatus(item.resource, now, item.kind === "social" ? [] : types)]),
          )}
          locale={locale}
          dictionary={dictionary}
          query={link}
          note={hasFilters(filters) ? guide.openFirst : guide.allShown}
        />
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
