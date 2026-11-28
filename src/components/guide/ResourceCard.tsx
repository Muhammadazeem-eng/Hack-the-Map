import { ChevronRight, Landmark, Navigation } from "lucide-react";
import Link from "next/link";
import { OpenBadge } from "@/components/guide/OpenBadge";
import { ServiceIcon } from "@/components/guide/ServiceIcon";
import { districtName } from "@/data/districts";
import { cn } from "@/lib/cn";
import type { NumberedResource } from "@/lib/guide/filters";
import { formatDistance } from "@/lib/guide/nearby";
import type { OpenStatus } from "@/lib/guide/open-now";
import { format, pick, type Dictionary, type Locale } from "@/lib/i18n";

type Props = {
  item: NumberedResource;
  status: OpenStatus;
  locale: Locale;
  dictionary: Dictionary;
  query: string;
  /** Kilometres from the starting point, when there is one. */
  distanceKm?: number | null;
};

/** The number badge. Social Services are square, the rest round, as on the map. */
export function NumberBadge({ number, kind, label }: { number: number; kind: NumberedResource["kind"]; label: string }) {
  return (
    <span
      className={cn(
        "flex size-8 shrink-0 items-center justify-center border-2 text-base font-bold tabular-nums",
        kind === "social" ? "rounded-md border-primary bg-primary text-on-primary" : "rounded-full border-ink bg-ink text-on-ink",
      )}
    >
      <span aria-hidden="true">{number}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function ResourceCard({ item, status, locale, dictionary, query, distanceKm }: Props) {
  const { resource, number, kind } = item;
  const { guide } = dictionary;
  const social = kind === "social";
  // One entry per service type, in the order staff arranged them.
  const types = [...new Map(resource.services.map((service) => [service.type.slug, service.type])).values()];

  return (
    <li>
      <Link
        href={`/${locale}/resource/${resource.slug}${query}`}
        className={cn(
          "group flex flex-col gap-2 rounded-lg border-2 bg-card p-3 transition-shadow duration-150 hover:shadow-card",
          social ? "border-primary" : "border-ink",
        )}
      >
        {social ? (
          <span className="flex items-center gap-2 text-base font-bold uppercase tracking-wide text-primary">
            <Landmark aria-hidden="true" className="size-5 shrink-0" />
            {guide.alwaysAvailable}
          </span>
        ) : null}
        <span className="flex items-start gap-3">
          <NumberBadge number={number} kind={kind} label={format(guide.mapNumber, { n: number })} />
          <span className="min-w-0 flex-1 font-heading text-xl font-bold leading-snug group-hover:underline">{resource.name}</span>
          <ChevronRight aria-hidden="true" className="mt-1 size-5 shrink-0" />
        </span>
        <OpenBadge status={status} dictionary={dictionary} className="self-start" />
        <span className="flex flex-wrap gap-x-3 gap-y-1 text-base font-bold">
          {types.map((type) => (
            <span key={type.slug} className="inline-flex items-center gap-1.5">
              <ServiceIcon name={type.icon} className="size-5 shrink-0" />
              {pick(type.name, locale)}
            </span>
          ))}
        </span>
        <span className="text-base text-muted-foreground">
          {resource.address} · {districtName(resource.district)}
        </span>
        {distanceKm !== undefined && distanceKm !== null ? (
          <span className="inline-flex items-center gap-1.5 text-base font-bold">
            <Navigation aria-hidden="true" className="size-5 shrink-0" />
            {format(guide.distanceAway, { distance: formatDistance(distanceKm, locale) })}
          </span>
        ) : null}
      </Link>
    </li>
  );
}
