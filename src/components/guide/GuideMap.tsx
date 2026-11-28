"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { useActive } from "@/lib/use-active";

export type MapPoint = {
  id: string;
  number: number;
  kind: "social" | "match";
  name: string;
  address: string;
  lat: number;
  lng: number;
  href: string;
  services: string[];
};

type Props = { points: MapPoint[]; label: string; detailsLabel: string; className?: string };

const BARCELONA: [number, number] = [41.3927, 2.1649];

/** A numbered marker. Social Services are dark squares, the rest light circles. */
function numberIcon(point: MapPoint): L.DivIcon {
  const social = point.kind === "social";
  const style = [
    "display:flex;align-items:center;justify-content:center;width:34px;height:34px",
    "font:700 16px/1 var(--font-sans);border:3px solid #231815;box-shadow:0 1px 4px rgb(0 0 0 / 0.4)",
    social ? "border-radius:6px;background:#231815;color:#fff" : "border-radius:50%;background:#fff;color:#231815",
  ].join(";");
  return L.divIcon({
    className: "",
    html: `<span style="${style}">${point.number}</span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18],
  });
}

function FitToPoints({ points }: { points: MapPoint[] }) {
  const map = useMap();
  const key = points.map((point) => point.id).join(",");

  useEffect(() => {
    if (points.length === 0) {
      map.setView(BARCELONA, 12, { animate: false });
    } else if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], 15, { animate: false });
    } else {
      map.fitBounds(L.latLngBounds(points.map((point) => [point.lat, point.lng])), {
        padding: [36, 36],
        maxZoom: 15,
        // No animation: leaving the page mid-animation made Leaflet throw.
        animate: false,
      });
    }
    // Only when the set of places changes, not on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);

  // The map can start hidden on phones. Redraw it when its box changes size.
  useEffect(() => {
    let alive = true;
    const observer = new ResizeObserver(() => {
      // Skip while hidden or after the map has been taken down.
      if (alive && map.getContainer().offsetParent !== null) map.invalidateSize({ animate: false });
    });
    observer.observe(map.getContainer());
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [map]);

  return null;
}

/** The guide on a map. Numbers match the list, so the map is never the only way in. */
export default function GuideMap({ points, label, detailsLabel, className }: Props) {
  const icons = useMemo(() => new Map(points.map((point) => [point.id, numberIcon(point)])), [points]);
  const active = useActive();

  return (
    <div role="region" aria-label={label} className={className}>
      {!active ? (
        <div className="h-full w-full rounded-2xl border-2 border-border bg-surface" />
      ) : (
      <MapContainer center={BARCELONA} zoom={12} scrollWheelZoom={false} className="h-full w-full rounded-2xl border-2 border-border">
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitToPoints points={points} />
        {points.map((point) => (
          <Marker
            key={point.id}
            position={[point.lat, point.lng]}
            icon={icons.get(point.id)}
            title={`${point.number}. ${point.name}`}
            alt={`${point.number}. ${point.name}`}
          >
            <Popup>
              <div style={{ font: "400 16px/1.4 var(--font-sans)", color: "#231815", minWidth: 200 }}>
                <p style={{ margin: 0, fontWeight: 700, fontSize: 18 }}>
                  {point.number}. {point.name}
                </p>
                <p style={{ margin: "4px 0" }}>{point.address}</p>
                <ul style={{ margin: "4px 0", paddingLeft: 18 }}>
                  {point.services.map((service) => (
                    <li key={service}>{service}</li>
                  ))}
                </ul>
                <a href={point.href} style={{ color: "#8a2003", fontWeight: 700, textDecoration: "underline" }}>
                  {detailsLabel}
                </a>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      )}
    </div>
  );
}
