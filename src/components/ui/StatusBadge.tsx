import { CircleCheck, CircleDashed, CircleOff, CircleX, Clock } from "lucide-react";
import type { ComponentType } from "react";
import admin from "@/i18n/admin.es.json";
import { cn } from "@/lib/cn";
import type { RevisionStatus } from "@/lib/types";

export type BadgeStatus = RevisionStatus | "inactive";

const styles: Record<BadgeStatus, { icon: ComponentType<{ className?: string }>; className: string }> = {
  draft: { icon: CircleDashed, className: "border-border text-foreground" },
  pending: { icon: Clock, className: "border-foreground bg-surface text-foreground" },
  published: { icon: CircleCheck, className: "border-success text-success" },
  rejected: { icon: CircleX, className: "border-danger text-danger" },
  inactive: { icon: CircleOff, className: "border-border border-dashed text-muted-foreground" },
};

/** Status as an icon and a word. Colour is extra, never the only signal. */
export function StatusBadge({ status }: { status: BadgeStatus }) {
  const { icon: Icon, className } = styles[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border-2 px-3 py-1 text-base font-bold",
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {admin.status[status]}
    </span>
  );
}
