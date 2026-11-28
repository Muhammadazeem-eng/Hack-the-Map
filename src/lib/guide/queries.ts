import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import { cacheTag } from "next/cache";
import { db } from "@/db";
import { resources, serviceHours, services, serviceTypes } from "@/db/schema";
import { GUIDE_TAG } from "@/lib/guide/cache";
import { filterGuide, type Guide, type GuideFilters } from "@/lib/guide/filters";
import { assemblePublicResources, type PublicResource, type ServiceTypeInfo } from "@/lib/guide/public-resource";

/**
 * The only module public pages and the PDF may read data from.
 *
 * Columns are selected by name. Internal columns (internal_notes,
 * contact_person, contact_email, edit_token) are never selected here.
 * Only active resources and active services are read.
 */

async function getAllPublicResources(): Promise<PublicResource[]> {
  "use cache";
  cacheTag(GUIDE_TAG);

  const resourceRows = await db
    .select({
      id: resources.id,
      slug: resources.slug,
      name: resources.name,
      address: resources.address,
      postalCode: resources.postalCode,
      district: resources.district,
      lat: resources.lat,
      lng: resources.lng,
      phone: resources.phone,
      email: resources.email,
      website: resources.website,
      howToGetThere: resources.howToGetThere,
      notes: resources.notes,
      lastReviewedAt: resources.lastReviewedAt,
    })
    .from(resources)
    .where(eq(resources.isActive, true));
  if (resourceRows.length === 0) return [];

  const serviceRows = await db
    .select({
      id: services.id,
      resourceId: services.resourceId,
      sortOrder: services.sortOrder,
      description: services.description,
      hoursNote: services.hoursNote,
      accessConditions: services.accessConditions,
      requiresAppointment: services.requiresAppointment,
      appointmentInfo: services.appointmentInfo,
      womenSpecific: services.womenSpecific,
      womenInfo: services.womenInfo,
      petsPolicy: services.petsPolicy,
      typeSlug: serviceTypes.slug,
      typeName: serviceTypes.name,
      typeIcon: serviceTypes.icon,
      typeAlwaysVisible: serviceTypes.alwaysVisible,
      typeSortOrder: serviceTypes.sortOrder,
    })
    .from(services)
    .innerJoin(serviceTypes, eq(services.serviceTypeId, serviceTypes.id))
    .where(
      and(
        eq(services.isActive, true),
        inArray(
          services.resourceId,
          resourceRows.map((row) => row.id),
        ),
      ),
    );

  const serviceIds = serviceRows.map((row) => row.id);
  const hourRows = serviceIds.length
    ? await db
        .select({
          serviceId: serviceHours.serviceId,
          weekday: serviceHours.weekday,
          opens: serviceHours.opens,
          closes: serviceHours.closes,
        })
        .from(serviceHours)
        .where(inArray(serviceHours.serviceId, serviceIds))
    : [];

  return assemblePublicResources(resourceRows, serviceRows, hourRows);
}

/** The guide for a set of filters. Social Services are always included. */
export async function getGuide(filters: GuideFilters): Promise<Guide> {
  return filterGuide(await getAllPublicResources(), filters);
}

export async function getPublicResource(slug: string): Promise<PublicResource | null> {
  const all = await getAllPublicResources();
  return all.find((resource) => resource.slug === slug) ?? null;
}

/** Service types in display order, for the filter bar. */
export async function getServiceTypes(): Promise<ServiceTypeInfo[]> {
  "use cache";
  cacheTag(GUIDE_TAG);
  return db
    .select({
      slug: serviceTypes.slug,
      name: serviceTypes.name,
      icon: serviceTypes.icon,
      alwaysVisible: serviceTypes.alwaysVisible,
    })
    .from(serviceTypes)
    .orderBy(asc(serviceTypes.sortOrder));
}
