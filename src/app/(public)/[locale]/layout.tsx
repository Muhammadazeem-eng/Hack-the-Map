import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { EmergencyBar } from "@/components/EmergencyBar";
import { HideWhenEmbedded } from "@/components/HideWhenEmbedded";
import { SiteFooter } from "@/components/SiteFooter";
import { SiteHeader } from "@/components/SiteHeader";
import { TranslationGuard } from "@/components/TranslationGuard";
import { fontVariables } from "@/lib/fonts";
import { getDictionary, isLocale, locales } from "@/lib/i18n";
import "../../globals.css";

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: LayoutProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const { site } = await getDictionary(locale);
  return {
    title: { default: `${site.title} | ${site.organisation}`, template: `%s | ${site.title}` },
    description: site.tagline,
  };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default async function PublicLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dictionary = await getDictionary(locale);

  return (
    <html lang={locale} className={fontVariables}>
      <body className="flex min-h-dvh flex-col antialiased">
        <TranslationGuard />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-background focus:px-4 focus:py-2 focus:font-bold"
        >
          {dictionary.site.skipToContent}
        </a>
        <HideWhenEmbedded>
          <SiteHeader locale={locale} dictionary={dictionary} />
          <EmergencyBar dictionary={dictionary} />
        </HideWhenEmbedded>
        <main id="main" className="flex-1">
          {children}
        </main>
        <HideWhenEmbedded>
          <SiteFooter dictionary={dictionary} />
        </HideWhenEmbedded>
      </body>
    </html>
  );
}
