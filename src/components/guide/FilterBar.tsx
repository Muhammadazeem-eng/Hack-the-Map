import { Check, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { ServiceIcon } from "@/components/guide/ServiceIcon";
import { districts } from "@/data/districts";
import { cn } from "@/lib/cn";
import {
  filtersToQuery,
  hasSelection,
  toggleDistrict,
  toggleType,
  type GuideFilters,
  type GuideView,
} from "@/lib/guide/filters";
import type { ServiceTypeInfo } from "@/lib/guide/public-resource";
import { pick, type Dictionary, type Locale } from "@/lib/i18n";

type Props = {
  locale: Locale;
  dictionary: Dictionary;
  filters: GuideFilters;
  view: GuideView;
  serviceTypes: ServiceTypeInfo[];
};

function FilterLink({
  href,
  selected,
  selectedLabel,
  icon,
  children,
}: {
  href: string;
  selected: boolean;
  selectedLabel: string;
  icon?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={selected ? "true" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full px-4 py-2 text-base transition-colors duration-150",
        // Selected: filled, thicker border, bold and a check mark. Not colour alone.
        selected
          ? "border-[3px] border-primary bg-primary font-bold text-on-primary"
          : "border-2 border-border bg-card text-foreground hover:border-primary hover:bg-primary-soft",
      )}
    >
      {selected ? <Check aria-hidden="true" className="size-5 shrink-0" /> : icon}
      <span>{children}</span>
      {selected ? <span className="sr-only">({selectedLabel})</span> : null}
    </Link>
  );
}

/**
 * Filters as plain links, so they work without JavaScript, can be shared as an
 * address and cost a weak phone nothing. Each link toggles one value.
 */
export function FilterBar({ locale, dictionary, filters, view, serviceTypes }: Props) {
  const { guide } = dictionary;
  const extra = { view: view === "map" ? "map" : undefined };
  const hrefFor = (next: GuideFilters) => `/${locale}${filtersToQuery(next, extra)}#results`;

  return (
    <section aria-labelledby="filters-heading" className="flex flex-col gap-6">
      <h2 id="filters-heading" className="sr-only">
        {guide.filtersHeading}
      </h2>

      <div className="flex flex-col gap-3">
        <h3 className="text-xl font-bold">{guide.filtersServices}</h3>
        <ul className="flex flex-wrap gap-2">
          {serviceTypes
            // Social Services are always shown, so filtering by them would do nothing.
            .filter((type) => !type.alwaysVisible)
            .map((type) => (
              // The key changes with the state, so a toggled chip is replaced whole.
              <li key={`${type.slug}-${filters.types.includes(type.slug)}`}>
                <FilterLink
                  href={hrefFor(toggleType(filters, type.slug))}
                  selected={filters.types.includes(type.slug)}
                  selectedLabel={guide.selected}
                  icon={<ServiceIcon name={type.icon} className="size-5 shrink-0 text-primary" />}
                >
                  {pick(type.name, locale)}
                </FilterLink>
              </li>
            ))}
        </ul>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="text-xl font-bold">{guide.filtersDistricts}</h3>
        {/* Districts no longer hide places, so say what choosing one does. */}
        <p className="-mt-1 text-muted-foreground">{guide.filtersDistrictsHint}</p>
        <ul className="flex flex-wrap gap-2">
          {districts.map((district) => (
            <li key={`${district.slug}-${filters.districts.includes(district.slug)}`}>
              <FilterLink
                href={hrefFor(toggleDistrict(filters, district.slug))}
                selected={filters.districts.includes(district.slug)}
                selectedLabel={guide.selected}
              >
                {district.name}
              </FilterLink>
            </li>
          ))}
        </ul>
      </div>

      {hasSelection(filters) ? (
        <p>
          <Link
            href={`/${locale}${filtersToQuery({ types: [], districts: [] }, extra)}#results`}
            scroll={false}
            className="inline-flex min-h-11 items-center gap-2 font-bold text-primary underline"
          >
            <X aria-hidden="true" className="size-5" />
            {guide.clearFilters}
          </Link>
        </p>
      ) : null}
    </section>
  );
}
