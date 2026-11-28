"use client";

import { SearchX } from "lucide-react";
import { ResourceCard } from "@/components/guide/ResourceCard";
import type { NumberedResource } from "@/lib/guide/filters";
import { arrangeNearby, formatDistance } from "@/lib/guide/nearby";
import type { OpenStatus } from "@/lib/guide/open-now";
import { format, type Dictionary, type Locale } from "@/lib/i18n";
import { useMyLocation } from "@/lib/my-location";

type Props = {
  /** In the server's order (open first), numbered. */
  items: NumberedResource[];
  /** Open or closed per resource id, worked out on the server for the request's moment. */
  statuses: Record<string, OpenStatus>;
  locale: Locale;
  dictionary: Dictionary;
  query: string;
  /** What the order means when there is no starting point. */
  note: string;
};

/**
 * The guide's list. Without a starting point it is the server's list as it is.
 * With one (see src/lib/my-location.ts), it is ordered nearest first, places
 * beyond the chosen distance are left out, and the numbers follow the new
 * order. The map applies the same arrangeNearby(), so the numbers match.
 * The position never leaves the browser for this.
 */
export function NearbyList({ items, statuses, locale, dictionary, query, note }: Props) {
  const { guide } = dictionary;
  const { position, radiusKm } = useMyLocation();

  const shown = position
    ? arrangeNearby(
        items,
        ({ resource }) => (resource.lat === null || resource.lng === null ? null : { lat: resource.lat, lng: resource.lng }),
        position,
        radiusKm,
      )
    : items.map((item) => ({ ...item, distanceKm: null }));

  const total = shown.length;
  const matches = shown.filter((item) => item.kind !== "social").length;
  const order = !position
    ? note
    : radiusKm === null
      ? guide.nearestFirst
      : format(guide.nearestWithin, { distance: formatDistance(radiusKm, locale) });

  return (
    <div className="flex flex-col gap-3">
      <h1 aria-live="polite" className="flex flex-wrap items-baseline gap-x-2 text-2xl font-bold">
        {total === 1 ? guide.resultsOne : format(guide.results, { count: total })}
        <span className="font-sans text-base font-normal text-muted-foreground">· {order}</span>
      </h1>
      <ul className="flex flex-col gap-3">
        {shown.map((item) => (
          <ResourceCard
            key={item.resource.id}
            item={item}
            status={statuses[item.resource.id] ?? { state: "unknown" }}
            locale={locale}
            dictionary={dictionary}
            query={query}
            distanceKm={item.distanceKm}
          />
        ))}
      </ul>
      {matches === 0 ? (
        <p className="flex items-start gap-3 rounded-lg border-2 border-dashed border-ink bg-card p-3">
          <SearchX aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-primary" />
          <span>{position && radiusKm !== null && items.some((item) => item.kind !== "social") ? guide.noneNearby : guide.noResults}</span>
        </p>
      ) : null}
    </div>
  );
}
