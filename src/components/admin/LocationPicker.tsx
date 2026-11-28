"use client";

import dynamic from "next/dynamic";
import { Field } from "@/components/ui/Field";
import form from "@/i18n/form.es.json";
import { fieldId } from "@/lib/form-state";

// Leaflet needs the browser, so the map is loaded on the client only.
const LocationMap = dynamic(() => import("@/components/admin/LocationMap"), {
  ssr: false,
  loading: () => <div className="h-72 w-full rounded-xl border-2 border-border bg-surface" />,
});

type Props = {
  lat: string;
  lng: string;
  onChange: (lat: string, lng: string) => void;
  errorFor: (id: string) => string | undefined;
};

export function LocationPicker({ lat, lng, onChange, errorFor }: Props) {
  const latNumber = Number(lat);
  const lngNumber = Number(lng);
  const position =
    lat.trim() !== "" && lng.trim() !== "" && Number.isFinite(latNumber) && Number.isFinite(lngNumber)
      ? { lat: latNumber, lng: lngNumber }
      : null;

  return (
    <div className="flex flex-col gap-4">
      <p className="text-base text-muted-foreground">{form.fields.locationHint}</p>
      {/* Own stacking context, so the map never covers the save bar. */}
      <div className="relative z-0">
        <LocationMap position={position} onPick={(pickedLat, pickedLng) => onChange(pickedLat.toFixed(6), pickedLng.toFixed(6))} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id={fieldId(["lat"])}
          label={form.fields.lat}
          inputMode="decimal"
          error={errorFor(fieldId(["lat"]))}
          value={lat}
          onChange={(event) => onChange(event.target.value, lng)}
        />
        <Field
          id={fieldId(["lng"])}
          label={form.fields.lng}
          inputMode="decimal"
          error={errorFor(fieldId(["lng"]))}
          value={lng}
          onChange={(event) => onChange(lat, event.target.value)}
        />
      </div>
    </div>
  );
}
