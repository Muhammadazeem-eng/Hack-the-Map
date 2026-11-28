import { Lock } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";

export function SiteFooter({ dictionary }: { dictionary: Dictionary }) {
  const { site } = dictionary;
  return (
    <footer className="bg-ink text-on-ink">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-6">
        <p className="font-heading text-lg font-bold">{site.slogan}</p>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-base">
          <span>{site.address}</span>
          <a href="https://www.arrelsfundacio.org" className="inline-flex min-h-11 items-center underline">
            arrelsfundacio.org
          </a>
          <span aria-hidden="true" className="hidden h-5 w-px bg-on-ink/50 sm:block" />
          {/* The back office has its own root layout, so this needs a full page load. */}
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/admin/login" className="inline-flex min-h-11 items-center gap-2 font-bold underline">
            <Lock aria-hidden="true" className="size-4" />
            {site.staffAccess}
          </a>
        </div>
      </div>
    </footer>
  );
}
