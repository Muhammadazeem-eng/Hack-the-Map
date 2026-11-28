"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { Check, Crosshair, LocateFixed, MapPin, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import { cn } from "@/lib/cn";
import {
  checkMyLocationSupport,
  requestMyLocation,
  setMyPosition,
  useMyLocation,
  type MyPosition,
} from "@/lib/my-location";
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

/** Labels for the position controls. Without them, the map has no position controls. */
export type LocateLabels = {
  button: string;
  marker: string;
  setOnMap: string;
  usePoint: string;
  cancel: string;
  pickHint: string;
};

type Props = {
  points: MapPoint[];
  label: string;
  detailsLabel: string;
  locate?: LocateLabels;
  /** The resource whose sheet is open: its marker is larger and the map centres on it. */
  selectedId?: string;
  className?: string;
};

const BARCELONA: [number, number] = [41.3927, 2.1649];

/**
 * A numbered marker. Social Services are maroon squares, the rest dark circles.
 * The open resource is larger and sits in a ring, so it stands out by size and shape.
 */
function numberIcon(point: MapPoint, selected: boolean): L.DivIcon {
  const social = point.kind === "social";
  const size = selected ? 44 : 34;
  const style = [
    `display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;box-sizing:border-box`,
    `font:700 ${selected ? 20 : 16}px/1 var(--font-sans);color:var(--color-on-ink);border:3px solid var(--color-card)`,
    social ? "border-radius:6px;background:var(--color-primary)" : "border-radius:50%;background:var(--color-ink)",
    selected
      ? "box-shadow:0 0 0 3px var(--color-primary),0 0 0 6px var(--color-card)"
      : "box-shadow:0 1px 4px rgb(0 0 0 / 0.4)",
  ].join(";");
  return L.divIcon({
    className: "",
    html: `<span style="${style}">${point.number}</span>`,
    iconSize: [34, 34],
    iconAnchor: [17, 17],
    popupAnchor: [0, -18],
  });
}

function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

/** A filled dot in a ring, with a text label beside it. Different shape from the numbered markers, and named. */
function youAreHereIcon(label: string): L.DivIcon {
  const dot = [
    "display:block;width:22px;height:22px;border-radius:50%;box-sizing:border-box",
    "background:var(--color-primary);border:4px solid var(--color-card);box-shadow:0 0 0 3px var(--color-primary)",
  ].join(";");
  const text = [
    "position:absolute;left:30px;top:-2px;white-space:nowrap;padding:2px 8px;border-radius:6px",
    "background:var(--color-card);color:var(--color-foreground);border:2px solid var(--color-primary)",
    "font:700 16px/1.3 var(--font-sans)",
  ].join(";");
  return L.divIcon({
    className: "",
    html: `<span style="${dot}"></span><span style="${text}">${escapeHtml(label)}</span>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });
}

/** How close to zoom in on a position. A district centre stands for a larger area than a device fix. */
function zoomFor(position: MyPosition): number {
  return position.source === "district" ? 14 : 15;
}

/** Draws the visitor's position, if they have one, and centres the map on a new one. */
function YouAreHere({ label }: { label: string }) {
  const map = useMap();
  const { position } = useMyLocation();
  const icon = useMemo(() => youAreHereIcon(label), [label]);

  useEffect(() => {
    // A point set by hand is already where the visitor is looking.
    if (!position || position.source === "manual") return;
    // No animation, for the same reason as in FitToPoints.
    map.setView([position.lat, position.lng], Math.max(map.getZoom(), zoomFor(position)), { animate: false });
  }, [map, position]);

  if (!position) return null;
  return (
    <>
      {position.accuracy !== null ? (
        <Circle
          center={[position.lat, position.lng]}
          radius={position.accuracy}
          pathOptions={{ className: "my-location-accuracy", interactive: false }}
        />
      ) : null}
      <Marker
        position={[position.lat, position.lng]}
        icon={icon}
        title={label}
        alt={label}
        keyboard={false}
        interactive={false}
        zIndexOffset={1000}
      />
    </>
  );
}

const controlButton = cn(
  "inline-flex min-h-11 items-center gap-2 rounded-full border-2 px-4 py-2 text-base font-bold shadow-card",
  "transition-colors duration-150",
);
const secondaryControl = cn(
  controlButton,
  "border-border bg-card text-foreground hover:border-primary hover:bg-primary-soft",
);
const primaryControl = cn(controlButton, "border-primary bg-primary text-on-primary hover:bg-primary-hover");

/**
 * The position controls over the map's top-right corner.
 *
 * "Show where I am" asks the device, only when pressed, and disappears when
 * the device cannot or may not answer. "Set on the map" shows a cross in the
 * middle of the map: the visitor moves the map (by dragging, or with the arrow
 * keys once the map has focus) and confirms. That works without GPS, for a
 * place other than where they are, and by keyboard.
 */
function LocationControls({ labels, map }: { labels: LocateLabels; map: L.Map | null }) {
  const location = useMyLocation();
  const [picking, setPicking] = useState(false);
  const setOnMapButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  useEffect(() => checkMyLocationSupport(), []);

  // After choosing or cancelling, put focus back where the visitor started, not on the page body.
  useEffect(() => {
    if (picking || !returnFocus.current) return;
    returnFocus.current = false;
    setOnMapButton.current?.focus();
  }, [picking]);

  function startPicking() {
    if (!map) return;
    const { position } = location;
    if (position) map.setView([position.lat, position.lng], Math.max(map.getZoom(), 15), { animate: false });
    setPicking(true);
    // The map takes the arrow keys while it has focus.
    map.getContainer().focus();
  }

  function finishPicking(save: boolean) {
    if (save && map) {
      const centre = map.getCenter();
      setMyPosition(centre.lat, centre.lng);
    }
    returnFocus.current = true;
    setPicking(false);
  }

  const busy = location.device === "locating";
  return (
    <>
      {picking ? (
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 z-[1000] flex items-center justify-center">
          <Crosshair className="size-12 text-primary drop-shadow-[0_0_2px_white]" strokeWidth={2.5} />
        </span>
      ) : null}
      <div className="absolute right-3 top-3 z-[1000] flex max-w-[calc(100%-4.5rem)] flex-col items-end gap-2">
        {picking ? (
          <>
            <p role="status" className="rounded-xl border-2 border-border bg-card px-3 py-2 text-base shadow-card">
              {labels.pickHint}
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={() => finishPicking(true)} className={primaryControl}>
                <Check aria-hidden="true" className="size-5 shrink-0" />
                {labels.usePoint}
              </button>
              <button type="button" onClick={() => finishPicking(false)} className={secondaryControl}>
                <X aria-hidden="true" className="size-5 shrink-0" />
                {labels.cancel}
              </button>
            </div>
          </>
        ) : (
          <>
            {location.device !== "unavailable" ? (
              <button
                type="button"
                onClick={requestMyLocation}
                aria-busy={busy}
                className={cn(secondaryControl, busy && "cursor-wait")}
              >
                <LocateFixed aria-hidden="true" className={cn("size-5 shrink-0", busy && "motion-safe:animate-pulse")} />
                {labels.button}
              </button>
            ) : null}
            <button ref={setOnMapButton} type="button" onClick={startPicking} className={secondaryControl}>
              <MapPin aria-hidden="true" className="size-5 shrink-0" />
              {labels.setOnMap}
            </button>
          </>
        )}
      </div>
    </>
  );
}

function FitToPoints({ points, selectedId }: { points: MapPoint[]; selectedId?: string }) {
  const map = useMap();
  const { position } = useMyLocation();
  const key = `${selectedId ?? ""}:${points.map((point) => point.id).join(",")}`;

  useEffect(() => {
    const selected = points.find((point) => point.id === selectedId);
    if (selected) {
      // An open resource sheet wins: the map shows the place being read about.
      map.setView([selected.lat, selected.lng], 15, { animate: false });
    } else if (position) {
      // With a position, the map stays around it when the places change.
      map.setView([position.lat, position.lng], Math.max(map.getZoom(), zoomFor(position)), { animate: false });
    } else if (points.length === 0) {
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
export default function GuideMap({ points, label, detailsLabel, locate, selectedId, className }: Props) {
  const icons = useMemo(
    () => new Map(points.map((point) => [point.id, numberIcon(point, point.id === selectedId)])),
    [points, selectedId],
  );
  const active = useActive();
  const [map, setMap] = useState<L.Map | null>(null);

  return (
    <div role="region" aria-label={label} className={cn("relative", className)}>
      {!active ? (
        <div className="h-full w-full bg-surface-strong" />
      ) : (
      <MapContainer
        ref={setMap}
        center={BARCELONA}
        zoom={12}
        scrollWheelZoom={false}
        className="h-full w-full"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitToPoints points={points} selectedId={selectedId} />
        {locate ? <YouAreHere label={locate.marker} /> : null}
        {points.map((point) => (
          <Marker
            key={point.id}
            position={[point.lat, point.lng]}
            icon={icons.get(point.id)}
            title={`${point.number}. ${point.name}`}
            alt={`${point.number}. ${point.name}`}
            zIndexOffset={point.id === selectedId ? 500 : 0}
          >
            <Popup>
              <div style={{ font: "400 16px/1.4 var(--font-sans)", color: "var(--color-foreground)", minWidth: 200 }}>
                <p style={{ margin: 0, fontWeight: 700, fontSize: 18 }}>
                  {point.number}. {point.name}
                </p>
                <p style={{ margin: "4px 0" }}>{point.address}</p>
                <ul style={{ margin: "4px 0", paddingLeft: 18 }}>
                  {point.services.map((service) => (
                    <li key={service}>{service}</li>
                  ))}
                </ul>
                <a href={point.href} style={{ color: "var(--color-primary)", fontWeight: 700, textDecoration: "underline" }}>
                  {detailsLabel}
                </a>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
      )}
      {active && locate ? <LocationControls labels={locate} map={map} /> : null}
    </div>
  );
}
