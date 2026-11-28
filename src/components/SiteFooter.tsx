import { ShieldCheck } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";

export function SiteFooter({ dictionary }: { dictionary: Dictionary }) {
  const { site } = dictionary;
  return (
    <footer className="mt-16 bg-ink text-on-ink">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-2">
          <p className="text-2xl font-bold text-surface-strong">{site.slogan}</p>
          <p className="flex items-center gap-2">
            <ShieldCheck aria-hidden="true" className="size-5 shrink-0 text-surface-strong" />
            {site.footerNote}
          </p>
        </div>
        <p>
          <a
            href="https://www.arrelsfundacio.org"
            className="inline-flex min-h-11 items-center font-bold text-on-ink underline decoration-cardboard decoration-2 hover:decoration-on-ink"
          >
            www.arrelsfundacio.org
          </a>
        </p>
      </div>
    </footer>
  );
}
