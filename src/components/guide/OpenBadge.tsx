import { Clock } from "lucide-react";
import { cn } from "@/lib/cn";
import type { OpenStatus } from "@/lib/guide/open-now";
import { statusLabel } from "@/lib/guide/status-label";
import type { Dictionary } from "@/lib/i18n";

type Props = { status: OpenStatus; dictionary: Dictionary; className?: string };

/** Whether a place is open, in words. The dot and the fill only repeat what the text says. */
export function OpenBadge({ status, dictionary, className }: Props) {
  const open = status.state === "open";
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-base font-bold",
        open ? "bg-success-soft text-success" : "bg-surface text-foreground",
        className,
      )}
    >
      {open ? (
        <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-success" />
      ) : status.state === "later" ? (
        <Clock aria-hidden="true" className="size-4 shrink-0" />
      ) : null}
      {statusLabel(status, dictionary.guide, dictionary.weekdays)}
    </span>
  );
}
