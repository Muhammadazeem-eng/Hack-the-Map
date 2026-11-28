import type { Locale } from "@/lib/types";

/**
 * Ordering by distance from the starting point ("you are here": the device,
 * a point set on the map, or the centre of the chosen districts), and leaving
 * out what is too far.
 *
 * One function for the list, the map and the PDF, so a number always means the
 * same place on all three. Social Services are never left out, however far:
 * that rule of the guide holds for every selection.
 */
export type LatLng = { lat: number; lng: number };

/** The distances a visitor can choose, in kilometres. Null means "any distance". */
export const RADIUS_CHOICES = [1, 2, 5] as const;
/** About 25 minutes on foot. */
export const DEFAULT_RADIUS_KM = 2;

/** Form field for the radius, sent with the PDF download beside lat and lng. */
export const RADIUS_FIELD = "radius";
export const RADIUS_ALL = "all";

/** Great-circle distance in kilometres. */
export function distanceKm(a: LatLng, b: LatLng): number {
  const rad = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat);
  const dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

/** Reads the radius from a form field or the store's text form. Anything unknown gives the default. */
export function parseRadius(value: unknown): number | null {
  if (value === RADIUS_ALL) return null;
  const km = Number(value);
  return (RADIUS_CHOICES as readonly number[]).includes(km) ? km : DEFAULT_RADIUS_KM;
}

export function radiusToField(radiusKm: number | null): string {
  return radiusKm === null ? RADIUS_ALL : String(radiusKm);
}

type Arrangeable = { kind: "social" | "match"; number: number };

/**
 * Orders by distance and renumbers: Social Services first, all of them, nearest
 * first; then the other places within the radius, nearest first. A place
 * without coordinates cannot be judged: it is kept last when any distance is
 * allowed, and left out otherwise. Ties keep their earlier order.
 */
export function arrangeNearby<T extends Arrangeable>(
  items: T[],
  coordsOf: (item: T) => LatLng | null,
  from: LatLng,
  radiusKm: number | null,
): (T & { distanceKm: number | null })[] {
  const measured = items.map((item, index) => {
    const coords = coordsOf(item);
    return { item, index, distance: coords ? distanceKm(from, coords) : null };
  });
  const byDistance = (a: (typeof measured)[number], b: (typeof measured)[number]) =>
    (a.distance ?? Infinity) - (b.distance ?? Infinity) || a.index - b.index;

  const social = measured.filter((entry) => entry.item.kind === "social").sort(byDistance);
  const matches = measured
    .filter((entry) => entry.item.kind !== "social")
    .filter((entry) =>
      radiusKm === null ? true : entry.distance !== null && entry.distance <= radiusKm,
    )
    .sort(byDistance);

  return [...social, ...matches].map((entry, position) => ({
    ...entry.item,
    number: position + 1,
    distanceKm: entry.distance,
  }));
}

/** "350 m" or "1,2 km", in the visitor's language. The one place distances are formatted. */
export function formatDistance(km: number, locale: Locale): string {
  if (km < 1) return `${Math.max(10, Math.round((km * 1000) / 10) * 10)} m`;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(km)} km`;
}
