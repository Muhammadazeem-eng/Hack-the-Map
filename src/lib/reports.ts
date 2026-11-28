import "server-only";
import { and, desc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { problemReports, resources } from "@/db/schema";
import type { ReportInput } from "@/lib/validation/report";

/**
 * Notices from visitors that something about a resource is wrong.
 * A notice never changes a resource: staff read it, check, and edit the
 * resource through the usual review workflow.
 */

/** Stores a notice for a published resource. Returns false when the resource is not public. */
export async function createReport(input: ReportInput): Promise<boolean> {
  const [resource] = await db
    .select({ id: resources.id })
    .from(resources)
    .where(and(eq(resources.slug, input.slug), eq(resources.isActive, true)))
    .limit(1);
  if (!resource) return false;
  await db.insert(problemReports).values({ resourceId: resource.id, kind: input.kind, message: input.message || null });
  return true;
}

export async function countOpenReports(): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(problemReports)
    .where(isNull(problemReports.resolvedAt));
  return row?.n ?? 0;
}

/** Notices nobody has dealt with yet, newest first. */
export async function listOpenReports() {
  return db
    .select({
      id: problemReports.id,
      kind: problemReports.kind,
      message: problemReports.message,
      createdAt: problemReports.createdAt,
      resourceId: resources.id,
      resourceName: resources.name,
    })
    .from(problemReports)
    .innerJoin(resources, eq(problemReports.resourceId, resources.id))
    .where(isNull(problemReports.resolvedAt))
    .orderBy(desc(problemReports.createdAt))
    .limit(200);
}

/** Marks a notice as dealt with. Nothing is deleted. */
export async function resolveReport(reportId: string, staffId: string): Promise<void> {
  await db
    .update(problemReports)
    .set({ resolvedAt: new Date(), resolvedBy: staffId })
    .where(and(eq(problemReports.id, reportId), isNull(problemReports.resolvedAt)));
}
