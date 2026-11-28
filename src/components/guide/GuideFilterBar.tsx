import { Check, Clock, PawPrint, Square, SquareCheck, Venus, X } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { DistrictPosition } from "@/components/guide/DistrictPosition";
import { PdfDownload } from "@/components/guide/PdfDownload";
import { RadiusSelect } from "@/components/guide/RadiusSelect";
import { ServiceIcon } from "@/components/guide/ServiceIcon";
import { ZoneSelect } from "@/components/guide/ZoneSelect";
import { districts } from "@/data/districts";
import { needs } from "@/data/needs";
import { cn } from "@/lib/cn";
import { filtersToQuery, hasFilters, printFilters, toggleNeed, type GuideFilters } from "@/lib/guide/filters";
import { format, pick, type Dictionary, type Locale } from "@/lib/i18n";

type Props = {
  locale: Locale;
  dictionary: Dictionary;
  filters: GuideFilters;
  /** How many resources the printed guide for this selection holds. */
  printCount: number;
};

function ConditionLink({ href, on, selectedLabel, icon, children }: { href: string; on: boolean; selectedLabel: string; icon: ReactNode; children: ReactNode }) {
  const Box = on ? SquareCheck : Square;
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={on ? "true" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-ink px-3 text-base font-bold transition-colors duration-150",
        on ? "bg-surface-strong" : "bg-card hover:bg-surface",
      )}
    >
      <Box aria-hidden="true" className="size-5 shrink-0" />
      {icon}
      {children}
      {on ? <span className="sr-only">({selectedLabel})</span> : null}
    </Link>
  );
}

/**
 * The filters of the guide. Every control is a link to the guide with that
 * choice, so filtering works without scripts and every selection has an address.
 */
export function GuideFilterBar({ locale, dictionary, filters, printCount }: Props) {
  const { guide, landing } = dictionary;
  const base = `/${locale}/guia`;
  // Printing one chosen resource is not a filter of the list.
  const current: GuideFilters = { ...filters, only: [] };
  const to = (next: GuideFilters) => `${base}${filtersToQuery(next)}`;
  const zone = current.districts[0] ?? "";
  const printed = printFilters(current);

  return (
    <nav aria-label={guide.filterBy} className="border-b-2 border-ink bg-surface">
      <div className="mx-auto flex max-w-[110rem] flex-col gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-24 shrink-0 font-bold text-muted-foreground">{guide.need}</span>
          <ul className="flex flex-wrap gap-2">
            {needs.map((need) => {
              const on = (current.needs ?? []).includes(need.slug);
              return (
                <li key={need.slug}>
                  <Link
                    href={to(toggleNeed(current, need.slug))}
                    scroll={false}
                    aria-current={on ? "true" : undefined}
                    className={cn(
                      "inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-ink px-3 font-heading text-base font-bold transition-colors duration-150",
                      on ? "bg-ink text-on-ink" : "bg-card hover:bg-surface-strong",
                    )}
                  >
                    {/* Selected shows a check mark, so the state does not depend on colour. */}
                    {on ? <Check aria-hidden="true" className="size-5 shrink-0" /> : <ServiceIcon name={need.icon} className="size-5 shrink-0" />}
                    {pick(need.name, locale)}
                    {on ? <span className="sr-only">({guide.selected})</span> : null}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="w-24 shrink-0 font-bold text-muted-foreground">{landing.condition}</span>
          <ConditionLink
            href={to({ ...current, open: !current.open })}
            on={Boolean(current.open)}
            selectedLabel={guide.selected}
            icon={<Clock aria-hidden="true" className="size-5 shrink-0" />}
          >
            {guide.openNow}
          </ConditionLink>
          <ConditionLink
            href={to({ ...current, women: !current.women })}
            on={Boolean(current.women)}
            selectedLabel={guide.selected}
            icon={<Venus aria-hidden="true" className="size-5 shrink-0" />}
          >
            {guide.forWomen}
          </ConditionLink>
          <ConditionLink
            href={to({ ...current, pets: !current.pets })}
            on={Boolean(current.pets)}
            selectedLabel={guide.selected}
            icon={<PawPrint aria-hidden="true" className="size-5 shrink-0" />}
          >
            {guide.withPet}
          </ConditionLink>

          <ZoneSelect
            label={landing.zone}
            value={zone}
            options={[
              { value: "", name: guide.zoneAll, href: to({ ...current, districts: [] }) },
              ...districts.map((district) => ({
                value: district.slug,
                name: district.name,
                href: to({ ...current, districts: [district.slug] }),
              })),
            ]}
          />
          {/* The chosen zone's centre becomes the starting point; renders nothing itself. */}
          <DistrictPosition districts={current.districts} />
          <RadiusSelect label={guide.radiusLabel} anyLabel={guide.radiusAll} locale={locale} />

          {hasFilters(current) ? (
            <Link href={base} scroll={false} className="inline-flex min-h-11 items-center gap-1 px-2 font-bold underline">
              <X aria-hidden="true" className="size-5" />
              {guide.clearFilters}
            </Link>
          ) : null}

          {/* A plain link, or a POST form when the visitor chose to include their position. */}
          <div key={`print-${printCount}`} className="ml-auto">
            <PdfDownload
              href={`/api/guide/pdf${filtersToQuery(printed, { locale })}`}
              fields={{
                locale,
                needs: (printed.needs ?? []).join(","),
                types: printed.types.join(","),
                districts: printed.districts.join(","),
                women: printed.women ? "1" : "",
                pets: printed.pets ? "1" : "",
              }}
              label={printCount === 1 ? guide.printMineOne : format(guide.printMine, { count: printCount })}
              hint={hasFilters(current) ? guide.downloadHint : guide.downloadSheetHint}
              includeLabel={guide.includeMyPosition}
            />
          </div>
        </div>
      </div>
    </nav>
  );
}
