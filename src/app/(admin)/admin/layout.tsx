import type { Metadata, Viewport } from "next";
import admin from "@/i18n/admin.es.json";
import { TranslationGuard } from "@/components/TranslationGuard";
import { fontVariables } from "@/lib/fonts";
import "../../globals.css";

export const metadata: Metadata = {
  title: { default: admin.title, template: `%s | ${admin.title}` },
  // The back office must never appear in search results.
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return (
    <html lang="es" className={fontVariables}>
      <body className="flex min-h-dvh flex-col antialiased">
        <TranslationGuard />
        {children}
      </body>
    </html>
  );
}
