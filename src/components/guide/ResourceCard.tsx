import { ArrowRight, MapPin } from "lucide-react";
import Link from "next/link";
import { ServiceIcon } from "@/components/guide/ServiceIcon";
import { districtName } from "@/data/districts";
import { cn } from "@/lib/cn";
import type { NumberedResource } from "@/lib/guide/filters";
import { format, pick, type Dictionary, type Locale } from "@/lib/i18n";

type Props = { item: NumberedResource; locale: Locale; dictionary: Dictionary; query: string };

/** The number badge. Social Services are square, the rest round, as on the map. */
export function NumberBadge({ number, kind, label }: { number: number; kind: NumberedResource["kind"]; label: string }) {
  return (
    <span
      className={cn(
        "flex size-10 shrink-0 items-center justify-center border-2 border-foreground text-lg font-bold",
        kind === "social" ? "rounded-md bg-foreground text-background" : "rounded-full bg-card text-foreground",
      )}
    >
      <span aria-hidden="true">{number}</span>
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function ResourceCard({ item, locale, dictionary, query }: Props) {
  const { resource, number, kind } = item;
  const { guide } = dictionary;
  // One entry per service type, in the order staff arranged them.
  const types = [...new Map(resource.services.map((service) => [service.type.slug, service.type])).values()];

  return (
    <li>
      <Link
        href={`/${locale}/resource/${resource.slug}${query}`}
        className="group flex gap-4 rounded-2xl border border-border-soft bg-card p-4 shadow-card transition-[box-shadow,border-color] duration-150 hover:border-primary hover:shadow-card-hover"
      >
        <NumberBadge number={number} kind={kind} label={format(guide.mapNumber, { n: number })} />
        <span className="flex min-w-0 flex-1 flex-col gap-2">
          <span className="text-xl font-bold leading-snug group-hover:underline">{resource.name}</span>
          <span className="flex items-start gap-2 text-base text-muted-foreground">
            <MapPin aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
            <span>
              {resource.address} · {districtName(resource.district)}
            </span>
          </span>
          <span className="flex flex-wrap gap-2">
            {types.map((type) => (
              <span
                key={type.slug}
                className="inline-flex items-center gap-1.5 rounded-full border border-cardboard bg-surface px-3 py-1 text-base font-bold"
              >
                <ServiceIcon name={type.icon} className="size-4 shrink-0 text-primary" />
                {pick(type.name, locale)}
              </span>
            ))}
          </span>
          <span className="inline-flex items-center gap-1 text-base font-bold text-primary">
            {guide.seeDetails}
            <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-150 group-hover:translate-x-1" />
          </span>
        </span>
      </Link>
    </li>
  );
}
