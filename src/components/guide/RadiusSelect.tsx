"use client";

import { Ruler } from "lucide-react";
import { useId } from "react";
import { RADIUS_CHOICES, formatDistance, parseRadius, radiusToField } from "@/lib/guide/nearby";
import type { Locale } from "@/lib/i18n";
import { setRadius, useMyLocation } from "@/lib/my-location";

type Props = { label: string; anyLabel: string; locale: Locale };

/**
 * How far from the starting point places are shown. Only there once there is a
 * starting point; without one, nothing is left out for distance.
 */
export function RadiusSelect({ label, anyLabel, locale }: Props) {
  const { position, radiusKm } = useMyLocation();
  const id = useId();
  if (!position) return null;

  return (
    <span className="flex items-center gap-2">
      <label htmlFor={id} className="font-bold text-muted-foreground">
        {label}
      </label>
      <span className="relative flex items-center">
        <Ruler aria-hidden="true" className="pointer-events-none absolute left-3 size-5" />
        <select
          id={id}
          value={radiusToField(radiusKm)}
          onChange={(event) => setRadius(parseRadius(event.target.value))}
          className="min-h-11 cursor-pointer rounded-md border-2 border-ink bg-card py-2 pl-10 pr-3 text-base font-bold"
        >
          {RADIUS_CHOICES.map((km) => (
            <option key={km} value={radiusToField(km)}>
              {formatDistance(km, locale)}
            </option>
          ))}
          <option value={radiusToField(null)}>{anyLabel}</option>
        </select>
      </span>
    </span>
  );
}
