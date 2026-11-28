"use client";

import { Languages } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/cn";
import { localeNames } from "@/lib/i18n";
import { locales, type Locale } from "@/lib/types";

type Props = { current: Locale; label: string };

function Links({ current, label, rest, query }: Props & { rest: string; query: string }) {
  return (
    <nav aria-label={label} className="flex items-center gap-1 rounded-md border-2 border-ink bg-card p-1">
      <Languages aria-hidden="true" className="ml-1 size-5 shrink-0" />
      <ul className="flex">
        {locales.map((locale) => {
          const isCurrent = locale === current;
          return (
            <li key={locale}>
              {/* A full page load is needed here: each language sets <html lang>. */}
              <a
                href={`/${locale}${rest ? `/${rest}` : ""}${query}`}
                lang={locale}
                hrefLang={locale}
                title={localeNames[locale]}
                aria-current={isCurrent ? "true" : undefined}
                className={cn(
                  "inline-flex min-h-11 min-w-11 items-center justify-center rounded px-2 text-base font-bold uppercase",
                  // The current language is filled, so it does not depend on colour alone.
                  isCurrent ? "bg-ink text-on-ink" : "text-foreground hover:bg-surface hover:underline",
                )}
              >
                <span aria-hidden="true">{locale}</span>
                <span className="sr-only">{localeNames[locale]}</span>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function LinksForCurrentPage(props: Props) {
  const pathname = usePathname();
  const params = useSearchParams();
  // The first path segment is the language. Swap it and keep the rest.
  const rest = pathname.split("/").slice(2).join("/");
  const query = params.toString();
  return <Links {...props} rest={rest} query={query ? `?${query}` : ""} />;
}

/** Links to the same page in each language, keeping the selected filters. */
export function LanguageSwitcher(props: Props) {
  return (
    // Until the address is known, link to the home page of each language.
    <Suspense fallback={<Links {...props} rest="" query="" />}>
      <LinksForCurrentPage {...props} />
    </Suspense>
  );
}
