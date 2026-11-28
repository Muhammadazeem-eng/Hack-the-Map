"use client";

import { MapPin } from "lucide-react";
import { useRouter } from "next/navigation";

type Props = {
  label: string;
  value: string;
  /** One entry per choice, each with the address that shows it. */
  options: { value: string; name: string; href: string }[];
};

/** The district to look in. Choosing one opens the guide for it. */
export function ZoneSelect({ label, value, options }: Props) {
  const router = useRouter();
  return (
    <span className="flex items-center gap-2">
      <label htmlFor="guide-zone" className="font-bold text-muted-foreground">
        {label}
      </label>
      <span className="relative flex items-center">
        <MapPin aria-hidden="true" className="pointer-events-none absolute left-3 size-5" />
        <select
          id="guide-zone"
          value={value}
          onChange={(event) => {
            const chosen = options.find((option) => option.value === event.target.value);
            if (chosen) router.push(chosen.href, { scroll: false });
          }}
          className="min-h-11 cursor-pointer rounded-md border-2 border-ink bg-card py-2 pl-10 pr-3 text-base font-bold"
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.name}
            </option>
          ))}
        </select>
      </span>
    </span>
  );
}
