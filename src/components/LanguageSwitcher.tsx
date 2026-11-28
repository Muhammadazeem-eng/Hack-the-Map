"use client";

import { Languages } from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { cn } from "@/lib/cn";
import { localeNames } from "@/lib/i18n";
import { locales, type Locale } from "@/lib/types";

type Props = { current: Locale; label: string };

function Links({ current, label, query }: Props & { query: string }) {
  const pathname = usePathname();
  // The first path segment is the language. Swap it and keep the rest.
  const rest = pathname.split("/").slice(2).join("/");

  return (
    <nav aria-label={label} className="flex items-center gap-2">
      <Languages aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
      <ul className="flex rounded-full border border-border bg-background p-1">
        {locales.map((locale) => {
          const isCurrent = locale === current;
          return (
            <li key={locale}>
              {/* A full page load is needed here: each language sets <html lang>. */}
              <a
                href={`/${locale}${rest ? `/${rest}` : ""}${query}`}
                lang={locale}
                hrefLang={locale}
                aria-current={isCurrent ? "true" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full px-4 text-base transition-colors duration-150",
                  // The current language is filled and bold, so it does not depend on colour.
                  isCurrent
                    ? "bg-primary font-bold text-on-primary"
                    : "text-foreground hover:bg-surface hover:underline",
                )}
              >
                {localeNames[locale]}
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

function LinksWithQuery(props: Props) {
  const params = useSearchParams();
  const query = params.toString();
  return <Links {...props} query={query ? `?${query}` : ""} />;
}

/** Links to the same page in each language, keeping the selected filters. */
export function LanguageSwitcher(props: Props) {
  return (
    <Suspense fallback={<Links {...props} query="" />}>
      <LinksWithQuery {...props} />
    </Suspense>
  );
}
