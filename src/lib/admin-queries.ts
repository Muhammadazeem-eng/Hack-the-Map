import "server-only";
import { asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { resources, revisions, serviceTypes } from "@/db/schema";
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
      district: resources.district,
      isActive: resources.isActive,
      lastReviewedAt: resources.lastReviewedAt,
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
