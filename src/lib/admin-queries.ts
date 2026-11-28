import "server-only";
import { asc, desc, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { problemReports, resources, revisions, serviceHours, services, serviceTypes, staffUsers } from "@/db/schema";
import { liveToInput } from "@/lib/resource-mapping";
import { loadLiveResource } from "@/lib/revisions";
import type { ResourceInput } from "@/lib/validation/resource";

/** Reads for the back office. Every caller must have checked the staff session. */

export async function listServiceTypeOptions(): Promise<Array<{ slug: string; name: string }>> {
  const rows = await db
    .select({ slug: serviceTypes.slug, name: serviceTypes.name })
    .from(serviceTypes)
    .orderBy(asc(serviceTypes.sortOrder));
  return rows.map((row) => ({ slug: row.slug, name: row.name.es }));
}

export async function listAdminResources() {
  return db
    .select({
      id: resources.id,
      name: resources.name,
      address: resources.address,
      district: resources.district,
      isActive: resources.isActive,
      lastReviewedAt: resources.lastReviewedAt,
      serviceNames: sql<string[]>`coalesce((select array_agg(t.name->>'es' order by s.sort_order) from services s join service_types t on t.id = s.service_type_id where s.resource_id = "resources"."id" and s.is_active), '{}')`,
      // Written out in full: Drizzle drops the table name from columns in a
      // single-table query, which made both subqueries compare a table with itself.
      serviceCount: sql<number>`(select count(*)::int from services s where s.resource_id = "resources"."id")`,
      openRevisions: sql<number>`(select count(*)::int from revisions v where v.resource_id = "resources"."id" and v.status in ('draft', 'pending'))`,
    })
    .from(resources)
    .orderBy(asc(resources.name));
}

/** Drafts and pending revisions: everything that is waiting and not yet public. */
export async function listOpenRevisions() {
  const rows = await db
    .select({
      id: revisions.id,
      status: revisions.status,
      source: revisions.source,
      resourceId: revisions.resourceId,
      payload: revisions.payload,
      submitterName: revisions.submitterName,
      createdAt: revisions.createdAt,
    })
    .from(revisions)
    .where(inArray(revisions.status, ["draft", "pending"]))
    .orderBy(desc(revisions.createdAt));

  return rows.map(({ payload, ...row }) => ({
    ...row,
    name: payload.name,
    district: payload.district,
    serviceCount: payload.services.length,
  }));
}

export async function getRevisionForReview(revisionId: string) {
  const [revision] = await db.select().from(revisions).where(eq(revisions.id, revisionId)).limit(1);
  if (!revision) return null;

  let published: ResourceInput | null = null;
  if (revision.resourceId) {
    const live = await loadLiveResource(revision.resourceId);
    published = live ? liveToInput(live) : null;
  }
  return { revision, published };
}

export async function getAdminResource(resourceId: string) {
  const live = await loadLiveResource(resourceId);
  if (!live) return null;
  const types = await db.select({ id: serviceTypes.id, name: serviceTypes.name }).from(serviceTypes);
  const typeName = new Map(types.map((type) => [type.id, type.name.es]));
  return {
    resource: live.resource,
    input: liveToInput(live),
    services: live.services.map((service) => ({
      id: service.id,
      name: typeName.get(service.serviceTypeId) ?? service.typeSlug,
      isActive: service.isActive,
    })),
  };
}

/** How many accounts can validate. The "not your own change" rule needs at least two. */
export async function countReviewers(): Promise<number> {
  const [row] = await db.select({ n: sql<number>`count(*)::int` }).from(staffUsers).where(eq(staffUsers.role, "reviewer"));
  return row?.n ?? 0;
}

/** Who wrote a revision, or null when it came from outside or does not exist. */
export async function getRevisionAuthor(revisionId: string): Promise<string | null> {
  const [row] = await db.select({ createdBy: revisions.createdBy }).from(revisions).where(eq(revisions.id, revisionId)).limit(1);
  return row?.createdBy ?? null;
}

/** Active resources by name, for choosing one in a form. */
export async function listResourceOptions(): Promise<Array<{ id: string; name: string }>> {
  return db.select({ id: resources.id, name: resources.name }).from(resources).where(eq(resources.isActive, true)).orderBy(asc(resources.name));
}

/** The numbers beside the menu entries. */
export async function getMenuCounts(): Promise<{ resources: number; pending: number; reports: number }> {
  const [[active], [pending], [reports]] = await Promise.all([
    db.select({ n: sql<number>`count(*)::int` }).from(resources).where(eq(resources.isActive, true)),
    db.select({ n: sql<number>`count(*)::int` }).from(revisions).where(eq(revisions.status, "pending")),
    db.select({ n: sql<number>`count(*)::int` }).from(problemReports).where(isNull(problemReports.resolvedAt)),
  ]);
  return { resources: active?.n ?? 0, pending: pending?.n ?? 0, reports: reports?.n ?? 0 };
}

/** Everything that has happened to a resource, newest first. */
export async function listResourceHistory(resourceId: string) {
  return db
    .select({
      id: revisions.id,
      status: revisions.status,
      source: revisions.source,
      createdAt: revisions.createdAt,
      reviewedAt: revisions.reviewedAt,
      reviewNote: revisions.reviewNote,
      reviewer: staffUsers.name,
    })
    .from(revisions)
    .leftJoin(staffUsers, eq(revisions.reviewedBy, staffUsers.id))
    .where(eq(revisions.resourceId, resourceId))
    .orderBy(desc(sql`coalesce(${revisions.reviewedAt}, ${revisions.createdAt})`))
    .limit(50);
}

/** One row per service of every resource, for the spreadsheet export. Public fields and state only. */
export async function listExportRows() {
  const rows = await db
    .select({
      serviceId: services.id,
      name: resources.name,
      address: resources.address,
      postalCode: resources.postalCode,
      district: resources.district,
      phone: resources.phone,
      email: resources.email,
      website: resources.website,
      resourceActive: resources.isActive,
      lastReviewedAt: resources.lastReviewedAt,
      service: serviceTypes.name,
      serviceActive: services.isActive,
      requiresAppointment: services.requiresAppointment,
      womenSpecific: services.womenSpecific,
      petsPolicy: services.petsPolicy,
      hoursNote: services.hoursNote,
    })
    .from(services)
    .innerJoin(resources, eq(services.resourceId, resources.id))
    .innerJoin(serviceTypes, eq(services.serviceTypeId, serviceTypes.id))
    .orderBy(asc(resources.name), asc(services.sortOrder));
  const hours = await db
    .select({ serviceId: serviceHours.serviceId, weekday: serviceHours.weekday, opens: serviceHours.opens, closes: serviceHours.closes })
    .from(serviceHours)
    .orderBy(asc(serviceHours.weekday), asc(serviceHours.opens));
  const byService = new Map<string, typeof hours>();
  for (const hour of hours) byService.set(hour.serviceId, [...(byService.get(hour.serviceId) ?? []), hour]);
  return rows.map((row) => ({ ...row, hours: byService.get(row.serviceId) ?? [] }));
}
