"use client";

import dynamic from "next/dynamic";
import type { LocateLabels, MapPoint } from "@/components/guide/GuideMap";

// Leaflet needs the browser, so the map is loaded on the client only.
const GuideMap = dynamic(() => import("@/components/guide/GuideMap"), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-surface-strong" />,
});

type Props = {
  points: MapPoint[];
  label: string;
  detailsLabel: string;
  locate?: LocateLabels;
  /** The resource whose sheet is open: its marker is larger and the map centres on it. */
  selectedId?: string;
  className?: string;
};

export function GuideMapLoader({ points, label, detailsLabel, locate, selectedId, className }: Props) {
  return (
    // Own stacking context, so map layers never cover the page header.
    <div className={`relative z-0 ${className ?? ""}`}>
      <GuideMap points={points} label={label} detailsLabel={detailsLabel} locate={locate} selectedId={selectedId} className="h-full w-full" />
    </div>
  );
}
