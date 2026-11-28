import { Phone, Scale, TriangleAlert } from "lucide-react";
import type { Dictionary } from "@/lib/i18n";

/** Numbers that work for anyone, at any time, with no credit. Shown on every public page. */
const EMERGENCY = "112";
const LEGAL_LINE = "635 439 400";

export function EmergencyBar({ dictionary }: { dictionary: Dictionary }) {
  const { site } = dictionary;
  return (
    <aside aria-label={site.emergencyQuestion} className="border-b-2 border-ink bg-card">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
        <p className="flex items-center gap-2 font-bold">
          <TriangleAlert aria-hidden="true" className="size-5 shrink-0 text-primary" />
          {site.emergencyQuestion}
        </p>
        <p className="hidden text-muted-foreground lg:block">{site.emergencyHint}</p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 sm:ml-auto">
          <a
            href={`tel:${EMERGENCY}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-primary bg-primary px-4 text-lg font-bold text-on-primary tabular-nums hover:bg-primary-hover"
          >
            <Phone aria-hidden="true" className="size-5" />
            {EMERGENCY}
          </a>
          <span className="font-bold">{site.legalLine}</span>
          <a
            href={`tel:${LEGAL_LINE.replaceAll(" ", "")}`}
            className="inline-flex min-h-11 items-center gap-2 rounded-md border-2 border-primary bg-card px-4 text-lg font-bold text-primary tabular-nums hover:bg-primary-soft"
          >
            <Scale aria-hidden="true" className="size-5" />
            {LEGAL_LINE}
          </a>
        </div>
      </div>
    </aside>
  );
}
