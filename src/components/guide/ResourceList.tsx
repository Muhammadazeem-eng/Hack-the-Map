import { Landmark, SearchX } from "lucide-react";
import { ResourceCard } from "@/components/guide/ResourceCard";
import type { NumberedResource } from "@/lib/guide/filters";
import { format, type Dictionary, type Locale } from "@/lib/i18n";

type Props = { items: NumberedResource[]; locale: Locale; dictionary: Dictionary; query: string };

/** The guide as a list. It carries everything the map does. */
export function ResourceList({ items, locale, dictionary, query }: Props) {
  const { guide } = dictionary;
  const social = items.filter((item) => item.kind === "social");
  const matches = items.filter((item) => item.kind === "match");

  return (
    <div className="flex flex-col gap-8">
      {social.length ? (
        <section
          aria-labelledby="social-heading"
          className="flex flex-col gap-4 rounded-2xl border-2 border-cardboard bg-surface p-4"
        >
          <div>
            <h3 id="social-heading" className="flex items-center gap-2 text-xl font-bold">
              <Landmark aria-hidden="true" className="size-6 shrink-0 text-primary" />
              {guide.socialServices}
            </h3>
            <p className="text-base text-muted-foreground">{guide.socialServicesNote}</p>
          </div>
          <ul className="flex flex-col gap-3">
            {social.map((item) => (
              <ResourceCard key={item.resource.id} item={item} locale={locale} dictionary={dictionary} query={query} />
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="matches-heading" className="flex flex-col gap-4">
        <h3 id="matches-heading" className="text-xl font-bold">
          {matches.length === 1 ? guide.resultsOne : format(guide.results, { count: matches.length })}
        </h3>
        {matches.length ? (
          <ul className="flex flex-col gap-3">
            {matches.map((item) => (
              <ResourceCard key={item.resource.id} item={item} locale={locale} dictionary={dictionary} query={query} />
            ))}
          </ul>
        ) : (
          <p className="flex items-start gap-3 rounded-2xl border border-border-soft bg-card p-4">
            <SearchX aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-primary" />
            <span>{guide.noResults}</span>
          </p>
        )}
      </section>
    </div>
  );
}
