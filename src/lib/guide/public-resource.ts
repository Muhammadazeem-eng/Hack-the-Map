import type { DistrictSlug } from "@/data/districts";
import type { I18nText, PetsPolicy, WomenSpecific } from "@/lib/types";

/**
 * What the public guide, the resource sheet and the PDF are allowed to know
 * about a resource. There is deliberately no internal field in these types.
 * The row types below are what the database query selects, column by column,
 * so an internal column cannot reach this module by accident.
 */

export type PublicHours = { weekday: number; opens: string; closes: string };

export type ServiceTypeInfo = { slug: string; name: I18nText; icon: string; alwaysVisible: boolean };

export type PublicService = {
  id: string;
  type: ServiceTypeInfo;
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
  /** ISO date of the last validation by Arrels. */
  lastReviewedAt: string | null;
  services: PublicService[];
};

/**
 * The few fields the filters and the open-now check read. The landing page
 * sends only these to the browser to count results as a person chooses.
 */
export type FilterableService = Pick<PublicService, "womenSpecific" | "petsPolicy" | "hours"> & {
  type: Pick<ServiceTypeInfo, "slug" | "alwaysVisible">;
};
export type FilterableResource = Pick<PublicResource, "slug" | "district"> & { services: FilterableService[] };

export function toFilterable(resource: PublicResource): FilterableResource {
  return {
    slug: resource.slug,
    district: resource.district,
    services: resource.services.map((service) => ({
      type: { slug: service.type.slug, alwaysVisible: service.type.alwaysVisible },
      womenSpecific: service.womenSpecific,
      petsPolicy: service.petsPolicy,
      hours: service.hours,
    })),
  };
}

export type PublicResourceRow = Omit<PublicResource, "services" | "lastReviewedAt"> & {
  lastReviewedAt: Date | null;
};

export type PublicServiceRow = Omit<PublicService, "type" | "hours"> & {
  resourceId: string;
  sortOrder: number;
  typeSlug: string;
  typeName: I18nText;
  typeIcon: string;
  typeAlwaysVisible: boolean;
  typeSortOrder: number;
};

export type PublicHoursRow = PublicHours & { serviceId: string };

/**
 * Builds the public view from rows that are already limited to active
 * resources and active services. A resource with no service left is dropped.
 */
export function assemblePublicResources(
  resourceRows: PublicResourceRow[],
  serviceRows: PublicServiceRow[],
  hourRows: PublicHoursRow[],
): PublicResource[] {
  const hoursByService = new Map<string, PublicHours[]>();
  for (const { serviceId, weekday, opens, closes } of hourRows) {
    const list = hoursByService.get(serviceId) ?? [];
    list.push({ weekday, opens, closes });
    hoursByService.set(serviceId, list);
  }

  const servicesByResource = new Map<string, PublicService[]>();
  const ordered = [...serviceRows].sort((a, b) => a.sortOrder - b.sortOrder);
  for (const row of ordered) {
    const list = servicesByResource.get(row.resourceId) ?? [];
    list.push({
      id: row.id,
      type: { slug: row.typeSlug, name: row.typeName, icon: row.typeIcon, alwaysVisible: row.typeAlwaysVisible },
      description: row.description,
      hours: (hoursByService.get(row.id) ?? []).sort(
        (a, b) => a.weekday - b.weekday || a.opens.localeCompare(b.opens),
      ),
      hoursNote: row.hoursNote,
      accessConditions: row.accessConditions,
      requiresAppointment: row.requiresAppointment,
      appointmentInfo: row.appointmentInfo,
      womenSpecific: row.womenSpecific,
      womenInfo: row.womenInfo,
      petsPolicy: row.petsPolicy,
    });
    servicesByResource.set(row.resourceId, list);
  }

  const resources: PublicResource[] = [];
  for (const row of resourceRows) {
    const services = servicesByResource.get(row.id);
    if (!services?.length) continue;
    resources.push({
      id: row.id,
      slug: row.slug,
      name: row.name,
      address: row.address,
      postalCode: row.postalCode,
      district: row.district,
      lat: row.lat,
      lng: row.lng,
      phone: row.phone,
      email: row.email,
      website: row.website,
      howToGetThere: row.howToGetThere,
      notes: row.notes,
      lastReviewedAt: row.lastReviewedAt ? row.lastReviewedAt.toISOString() : null,
      services,
    });
  }
  return resources.sort((a, b) => a.name.localeCompare(b.name, "es"));
}
