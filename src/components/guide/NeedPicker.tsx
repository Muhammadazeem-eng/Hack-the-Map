"use client";

import { ArrowRight, Check, Clock, MapPin, PawPrint, Square, SquareCheck, Venus } from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ServiceIcon } from "@/components/guide/ServiceIcon";
import { buttonClasses } from "@/components/ui/Button";
import type { DistrictSlug } from "@/data/districts";
import { cn } from "@/lib/cn";
import { format } from "@/lib/format";
import { filterGuide, filtersToQuery, type GuideFilters } from "@/lib/guide/filters";
import { barcelonaNow, type Moment } from "@/lib/guide/open-now";
import type { FilterableResource } from "@/lib/guide/public-resource";

export type PickerLabels = {
  title: string;
  hint: string;
  condition: string;
  zone: string;
  anyZone: string;
  see: string;
  seeOne: string;
  forWomen: string;
  withPet: string;
  openNow: string;
};

type Props = {
  locale: string;
  index: FilterableResource[];
  needs: { slug: string; name: string; icon: string }[];
  districts: { slug: DistrictSlug; name: string }[];
  labels: PickerLabels;
};

function Condition({ pressed, onToggle, icon, children }: { pressed: boolean; onToggle: () => void; icon: ReactNode; children: ReactNode }) {
  const Box = pressed ? SquareCheck : Square;
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onToggle}
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-ink px-3 text-base font-bold transition-colors duration-150",
        pressed ? "bg-surface" : "bg-card hover:bg-surface",
      )}
    >
      <Box aria-hidden="true" className="size-5 shrink-0" />
      {icon}
      {children}
    </button>
  );
}

/** "What do you need today?": a person chooses, sees how many places fit, and opens the guide with that selection. */
export function NeedPicker({ locale, index, needs, districts, labels }: Props) {
  const [chosen, setChosen] = useState<string[]>([]);
  const [women, setWomen] = useState(false);
  const [pets, setPets] = useState(false);
  // The moment "open now" was ticked; null while it is off.
  const [now, setNow] = useState<Moment | null>(null);
  const [district, setDistrict] = useState<DistrictSlug | "">("");

  const filters: GuideFilters = {
    needs: chosen,
    types: [],
    districts: district ? [district] : [],
    women,
    pets,
    open: now !== null,
  };
  const guide = filterGuide(index, filters, now ?? undefined);
  const count = guide.socialServices.length + guide.matches.length;

  const toggleNeed = (slug: string) =>
    setChosen((list) => (list.includes(slug) ? list.filter((item) => item !== slug) : [...list, slug]));

  return (
    <section aria-labelledby="picker-title" className="rounded-xl border-2 border-ink bg-card p-5 shadow-card md:p-6">
      <h2 id="picker-title" className="flex flex-wrap items-baseline gap-x-3 text-2xl font-bold">
        {labels.title}
        <span className="font-sans text-base font-normal text-muted-foreground">{labels.hint}</span>
      </h2>

      <ul className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {needs.map((need) => {
          const pressed = chosen.includes(need.slug);
          return (
            <li key={need.slug}>
              <button
                type="button"
                aria-pressed={pressed}
                onClick={() => toggleNeed(need.slug)}
                className={cn(
                  "relative flex h-full min-h-20 w-full cursor-pointer flex-col items-start justify-between gap-2 rounded-md border-2 border-ink p-3 text-left font-heading text-base font-bold leading-tight transition-colors duration-150",
                  pressed ? "bg-ink text-on-ink" : "bg-card hover:bg-surface",
                )}
              >
                <ServiceIcon name={need.icon} className="size-6 shrink-0" />
                {/* The check mark shows the choice without relying on the fill. */}
                {pressed ? <Check aria-hidden="true" className="absolute right-2 top-2 size-5" /> : null}
                {need.name}
              </button>
            </li>
          );
        })}
      </ul>

      <div role="group" aria-labelledby="picker-condition" className="mt-4 flex flex-wrap items-center gap-2">
        <span id="picker-condition" className="mr-1 font-bold text-muted-foreground">
          {labels.condition}
        </span>
        <Condition pressed={women} onToggle={() => setWomen((value) => !value)} icon={<Venus aria-hidden="true" className="size-5 shrink-0" />}>
          {labels.forWomen}
        </Condition>
        <Condition pressed={pets} onToggle={() => setPets((value) => !value)} icon={<PawPrint aria-hidden="true" className="size-5 shrink-0" />}>
          {labels.withPet}
        </Condition>
        <Condition
          pressed={now !== null}
          onToggle={() => setNow((value) => (value ? null : barcelonaNow()))}
          icon={<Clock aria-hidden="true" className="size-5 shrink-0" />}
        >
          {labels.openNow}
        </Condition>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label htmlFor="picker-zone" className="mr-1 font-bold text-muted-foreground">
          {labels.zone}
        </label>
        <span className="relative flex min-w-0 flex-1 items-center">
          <MapPin aria-hidden="true" className="pointer-events-none absolute left-3 size-5" />
          <select
            id="picker-zone"
            value={district}
            onChange={(event) => setDistrict(event.target.value as DistrictSlug | "")}
            className="min-h-11 w-full cursor-pointer rounded-md border-2 border-ink bg-card py-2 pl-10 pr-3 text-base font-bold"
          >
            <option value="">{labels.anyZone}</option>
            {districts.map((item) => (
              <option key={item.slug} value={item.slug}>
                {item.name}
              </option>
            ))}
          </select>
        </span>
      </div>

      <Link href={`/${locale}/guia${filtersToQuery(filters)}`} className={buttonClasses("primary", "mt-5 w-full text-lg")}>
        {/* Keyed, so a new count replaces the text whole: a translated page cannot survive edits in place. */}
        <span key={count} aria-live="polite">
          {count === 1 ? labels.seeOne : format(labels.see, { count })}
        </span>
        <ArrowRight aria-hidden="true" className="size-5" />
      </Link>
    </section>
  );
}
