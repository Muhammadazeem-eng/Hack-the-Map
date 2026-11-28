import type { DistrictSlug } from "@/data/districts";
import type { LiveResource } from "@/lib/resource-mapping";
import type { I18nText, PetsPolicy, WomenSpecific } from "@/lib/types";

/**
 * What the public guide, the resource sheet and the PDF are allowed to know
 * about a resource. There is deliberately no internal field in these types, and
 * toPublicResource() copies fields one by one, so nothing internal can slip
 * through by accident.
 */

export type PublicHours = { weekday: number; opens: string; closes: string };

export type PublicService = {
  id: string;
  type: { slug: string; name: I18nText; icon: string; alwaysVisible: boolean };
  description: I18nText | null;
  hours: PublicHours[];
  hoursNote: I18nText | null;
  accessConditions: I18nText | null;
  requiresAppointment: boolean;
  appointmentInfo: I18nText | null;
  womenSpecific: WomenSpecific;
  womenInfo: I18nText | null;
  petsPolicy: PetsPolicy;
};

export type PublicResource = {
  id: string;
  slug: string;
  name: string;
  address: string;
  postalCode: string | null;
  district: DistrictSlug;
  lat: number | null;
  lng: number | null;
  phone: string | null;
  email: string | null;
  website: string | null;
  howToGetThere: I18nText | null;
  notes: I18nText | null;
  lastReviewedAt: string | null;
  services: PublicService[];
};

export type ServiceTypeInfo = PublicService["type"];

/**
 * Builds the public view of a resource. Inactive services are left out.
 * Returns null when the resource is inactive or has no active service.
 */
export function toPublicResource(
  live: LiveResource,
  typesBySlug: ReadonlyMap<string, ServiceTypeInfo>,
): PublicResource | null {
  const { resource } = live;
  if (!resource.isActive) return null;

  const services: PublicService[] = [];
  for (const service of [...live.services].sort((a, b) => a.sortOrder - b.sortOrder)) {
    const type = typesBySlug.get(service.typeSlug);
    if (!service.isActive || !type) continue;
    services.push({
      id: service.id,
      type,
      description: service.description,
      hours: service.hours
        .map((hour) => ({ weekday: hour.weekday, opens: hour.opens, closes: hour.closes }))
        .sort((a, b) => a.weekday - b.weekday || a.opens.localeCompare(b.opens)),
      hoursNote: service.hoursNote,
      accessConditions: service.accessConditions,
      requiresAppointment: service.requiresAppointment,
      appointmentInfo: service.appointmentInfo,
      womenSpecific: service.womenSpecific,
      womenInfo: service.womenInfo,
      petsPolicy: service.petsPolicy,
    });
  }
  if (services.length === 0) return null;

  return {
    id: resource.id,
    slug: resource.slug,
    name: resource.name,
    address: resource.address,
    postalCode: resource.postalCode,
    district: resource.district,
    lat: resource.lat,
    lng: resource.lng,
    phone: resource.phone,
    email: resource.email,
    website: resource.website,
    howToGetThere: resource.howToGetThere,
    notes: resource.notes,
    lastReviewedAt: resource.lastReviewedAt ? resource.lastReviewedAt.toISOString() : null,
    services,
  };
}
