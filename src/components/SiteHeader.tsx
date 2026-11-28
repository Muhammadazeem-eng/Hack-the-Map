import { existsSync } from "node:fs";
import path from "node:path";
import { Download } from "lucide-react";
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
    <header className="border-b-2 border-ink bg-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3">
        <Link href={`/${locale}`} className="group flex min-h-11 items-center gap-4">
          {hasLogo ? (
            <Image src={LOGO_PATH} alt={site.organisation} width={1134} height={624} className="h-11 w-auto mix-blend-multiply" priority />
          ) : (
            <span className="text-xl font-bold">{site.organisation}</span>
          )}
          <span aria-hidden="true" className="h-8 w-0.5 bg-ink" />
          <span className="font-heading text-xl font-bold group-hover:underline">{site.title}</span>
        </Link>
        {/* On a phone these two share one row, so the guide starts higher up. */}
        <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2 sm:w-auto">
          {/* A plain link: the PDF is a file, not a page of the app. */}
          <a href={`/api/guide/pdf?locale=${locale}`} className="inline-flex min-h-11 items-center gap-2 font-bold underline">
            <Download aria-hidden="true" className="size-5" />
            {site.fullGuidePdf}
          </a>
          <LanguageSwitcher current={locale} label={site.language} />
        </div>
      </div>
    </header>
  );
}
