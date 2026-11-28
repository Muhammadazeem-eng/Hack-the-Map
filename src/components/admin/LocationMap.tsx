"use client";

import "leaflet/dist/leaflet.css";
import { CircleMarker, MapContainer, TileLayer, useMapEvents } from "react-leaflet";
import { useActive } from "@/lib/use-active";

type Props = {
  position: { lat: number; lng: number } | null;
  onPick: (lat: number, lng: number) => void;
};

const BARCELONA: [number, number] = [41.3927, 2.1649];

function ClickHandler({ onPick }: { onPick: Props["onPick"] }) {
  useMapEvents({
    click(event) {
      onPick(event.latlng.lat, event.latlng.lng);
    },
  });
  return null;
}

/** A small map for choosing where a resource is. The coordinate inputs do the same job by keyboard. */
export default function LocationMap({ position, onPick }: Props) {
  const active = useActive();
  if (!active) return <div className="h-72 w-full rounded-xl border-2 border-border bg-surface" />;

  return (
    <MapContainer
      center={position ? [position.lat, position.lng] : BARCELONA}
      zoom={position ? 15 : 12}
      scrollWheelZoom={false}
      className="h-72 w-full rounded-xl border-2 border-border"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <ClickHandler onPick={onPick} />
      {position ? (
        <CircleMarker
          center={[position.lat, position.lng]}
          radius={11}
          pathOptions={{ color: "#231815", weight: 3, fillColor: "#8a2003", fillOpacity: 1 }}
        />
      ) : null}
    </MapContainer>
  );
}
