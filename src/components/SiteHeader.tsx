import { existsSync } from "node:fs";
import path from "node:path";
import Image from "next/image";
import Link from "next/link";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import type { Dictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/types";

const LOGO_PATH = "/brand/arrels-logo.png";

// The logo file is optional. Until it is added, the organisation name is shown as text.
const hasLogo = existsSync(path.join(process.cwd(), "public", LOGO_PATH));

type Props = { locale: Locale; dictionary: Dictionary };

export function SiteHeader({ locale, dictionary }: Props) {
  const { site } = dictionary;
  return (
    <header className="border-b border-border-soft bg-card">
      <div aria-hidden="true" className="h-1.5 bg-primary" />
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
        <Link href={`/${locale}`} className="group flex min-h-11 flex-col justify-center sm:flex-row sm:items-center sm:gap-3">
          {hasLogo ? (
            <Image src={LOGO_PATH} alt={site.organisation} width={1134} height={624} className="h-12 w-auto" priority />
          ) : (
            <span className="text-lg font-bold leading-tight tracking-tight text-foreground sm:text-xl">{site.organisation}</span>
          )}
          <span aria-hidden="true" className="hidden h-7 w-px bg-cardboard sm:block" />
          <span className="text-base font-bold leading-tight text-primary group-hover:underline sm:text-lg">{site.title}</span>
        </Link>
        <LanguageSwitcher current={locale} label={site.language} />
      </div>
    </header>
  );
}
