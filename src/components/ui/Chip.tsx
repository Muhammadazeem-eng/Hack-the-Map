import { Check } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

type ChipProps = {
  selected: boolean;
  onToggle: () => void;
  icon?: ReactNode;
  children: ReactNode;
};

/**
 * A toggle button for filters. The selected state changes the fill, the border
 * weight and adds a check mark, so it does not depend on colour.
 */
export function Chip({ selected, onToggle, icon, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onToggle}
      className={cn(
        "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-base transition-colors duration-150",
        selected
          ? "border-[3px] border-primary bg-primary font-bold text-on-primary"
          : "border-2 border-border bg-background text-foreground hover:bg-surface",
      )}
    >
      {selected ? <Check aria-hidden="true" className="size-5 shrink-0" /> : icon}
      <span>{children}</span>
    </button>
  );
}
