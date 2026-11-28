import "server-only";
import { randomBytes } from "node:crypto";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { resources, revisions, serviceHours, services, serviceTypes } from "@/db/schema";
import {
  inputToResourceColumns,
  inputToServiceRows,
  liveToInput,
  stripInternalFields,
  type LiveResource,
} from "@/lib/resource-mapping";
import { slugify, uniqueSlug } from "@/lib/slug";
import type { RevisionSource } from "@/lib/types";
import { resourceInputSchema, type ResourceInput } from "@/lib/validation/resource";

/**
 * The publishing workflow. See .claude/skills/publishing-workflow/SKILL.md.
 *
 * This file is the only place that writes resource content to the live tables.
 * It has no Next.js imports so scripts can use it; Server Actions must call
 * refreshGuide() after anything here that changes what the public can see.
 * Callers are responsible for checking the staff session first.
 */

export class RevisionError extends Error {
  constructor(
    public readonly code: "not_found" | "already_reviewed" | "unknown_type",
    message: string,
  ) {
    super(message);
    this.name = "RevisionError";
  }
}

/** The published version of a resource with its services and hours. */
export async function loadLiveResource(resourceId: string): Promise<LiveResource | null> {
  const [resource] = await db.select().from(resources).where(eq(resources.id, resourceId)).limit(1);
  if (!resource) return null;

  const serviceRows = await db
    .select({ service: services, typeSlug: serviceTypes.slug })
    .from(services)
    .innerJoin(serviceTypes, eq(services.serviceTypeId, serviceTypes.id))
    .where(eq(services.resourceId, resourceId))
    .orderBy(asc(services.sortOrder));

  const serviceIds = serviceRows.map((row) => row.service.id);
  const hourRows = serviceIds.length
    ? await db.select().from(serviceHours).where(inArray(serviceHours.serviceId, serviceIds))
    : [];

  return {
    resource,
    services: serviceRows.map(({ service, typeSlug }) => ({
      ...service,
      typeSlug,
      hours: hourRows.filter((hour) => hour.serviceId === service.id),
    })),
  };
}

type SaveOptions = {
  status: "draft" | "pending";
  source: RevisionSource;
  /** The published resource this revision proposes to change. Omit for a new resource. */
  resourceId?: string;
  /** An existing draft or pending revision to overwrite. */
  revisionId?: string;
  staffId?: string;
  submitter?: { name?: string; email?: string; note?: string };
};

/**
 * Stores proposed content. Never touches the live tables, so the public guide
 * is unchanged until a staff member validates the revision.
 */
export async function saveRevision(rawInput: unknown, options: SaveOptions): Promise<{ id: string }> {
  let input: ResourceInput = resourceInputSchema.parse(rawInput);

  // Refuse a service type that does not exist now, not later when someone tries to validate.
  const knownTypes = new Set((await db.select({ slug: serviceTypes.slug }).from(serviceTypes)).map((type) => type.slug));
  if (input.services.some((service) => !knownTypes.has(service.type))) {
    throw new RevisionError("unknown_type", "Unknown service type");
  }

  if (options.source === "external") {
    // Outside organisations can never set internal fields. For an update, carry
    // over what Arrels already holds so validating does not erase it.
    input = stripInternalFields(input);
    if (options.resourceId) {
      const live = await loadLiveResource(options.resourceId);
      if (!live) throw new RevisionError("not_found", "Resource not found");
      const current = liveToInput(live);
      input = {
        ...input,
        internalNotes: current.internalNotes,
        contactPerson: current.contactPerson,
        contactEmail: current.contactEmail,
        // The external form does not edit the map position.
        lat: input.lat ?? current.lat,
        lng: input.lng ?? current.lng,
      };
    }
  }

  if (options.revisionId) {
    const [existing] = await db
      .select({ status: revisions.status })
      .from(revisions)
      .where(eq(revisions.id, options.revisionId))
      .limit(1);
    if (!existing) throw new RevisionError("not_found", "Revision not found");
    if (existing.status !== "draft" && existing.status !== "pending") {
      throw new RevisionError("already_reviewed", "This revision has already been reviewed");
    }
    await db
      .update(revisions)
      .set({ payload: input, status: options.status, updatedAt: new Date() })
      .where(eq(revisions.id, options.revisionId));
    return { id: options.revisionId };
  }

  const [created] = await db
    .insert(revisions)
    .values({
      resourceId: options.resourceId ?? null,
      source: options.source,
      status: options.status,
      payload: input,
      submitterName: options.submitter?.name || null,
      submitterEmail: options.submitter?.email || null,
      submitterNote: options.submitter?.note || null,
      createdBy: options.staffId ?? null,
    })
    .returning({ id: revisions.id });
  return { id: created.id };
}

/**
 * Validates a revision: copies its content into the live tables in one
 * transaction. This is the only way information becomes public.
 */
export async function publishRevision(
  revisionId: string,
  staffId: string,
): Promise<{ resourceId: string; slug: string }> {
  return db.transaction(async (tx) => {
    const [revision] = await tx.select().from(revisions).where(eq(revisions.id, revisionId)).limit(1);
    if (!revision) throw new RevisionError("not_found", "Revision not found");
    if (revision.status !== "draft" && revision.status !== "pending") {
      throw new RevisionError("already_reviewed", "This revision has already been reviewed");
    }

    // Validate again: the payload may have been stored by an older version of the form.
    const input = resourceInputSchema.parse(revision.payload);
    const columns = inputToResourceColumns(input);
    const now = new Date();

    const types = await tx.select({ id: serviceTypes.id, slug: serviceTypes.slug }).from(serviceTypes);
    const typeIdBySlug = new Map(types.map((type) => [type.slug, type.id]));

    let resourceId = revision.resourceId;
    let slug: string;
    const previousActive = new Map<string, boolean[]>();

    if (resourceId) {
      const existingServices = await tx
        .select({ typeId: services.serviceTypeId, isActive: services.isActive })
        .from(services)
        .where(eq(services.resourceId, resourceId))
        .orderBy(asc(services.sortOrder));
      for (const service of existingServices) {
        previousActive.set(service.typeId, [...(previousActive.get(service.typeId) ?? []), service.isActive]);
      }

      const [updated] = await tx
        .update(resources)
        .set({ ...columns, lastReviewedAt: now, updatedAt: now })
        .where(eq(resources.id, resourceId))
        .returning({ slug: resources.slug });
      if (!updated) throw new RevisionError("not_found", "Resource not found");
      slug = updated.slug;

      // Hours are removed with their services (cascade).
      await tx.delete(services).where(eq(services.resourceId, resourceId));
    } else {
      const taken = await tx.select({ slug: resources.slug }).from(resources);
      slug = uniqueSlug(slugify(input.name), new Set(taken.map((row) => row.slug)));
      const [created] = await tx
        .insert(resources)
        .values({
          ...columns,
          slug,
          editToken: randomBytes(24).toString("base64url"),
          lastReviewedAt: now,
        })
        .returning({ id: resources.id });
      resourceId = created.id;
    }

    for (const { row, hours } of inputToServiceRows(input, typeIdBySlug, previousActive)) {
      const [service] = await tx
        .insert(services)
        .values({ ...row, resourceId })
        .returning({ id: services.id });
      if (hours.length) {
        await tx.insert(serviceHours).values(hours.map((hour) => ({ ...hour, serviceId: service.id })));
      }
    }

    await tx
      .update(revisions)
      .set({ status: "published", resourceId, reviewedBy: staffId, reviewedAt: now, updatedAt: now })
      .where(eq(revisions.id, revisionId));

    return { resourceId, slug };
  });
}

/** Declines a revision. The live tables are not touched. */
export async function rejectRevision(revisionId: string, staffId: string, note: string): Promise<void> {
  const now = new Date();
  const [revision] = await db
    .select({ status: revisions.status })
    .from(revisions)
    .where(eq(revisions.id, revisionId))
    .limit(1);
  if (!revision) throw new RevisionError("not_found", "Revision not found");
  if (revision.status !== "draft" && revision.status !== "pending") {
    throw new RevisionError("already_reviewed", "This revision has already been reviewed");
  }
  await db
    .update(revisions)
    .set({
      status: "rejected",
      reviewNote: note.trim().slice(0, 2000) || null,
      reviewedBy: staffId,
      reviewedAt: now,
      updatedAt: now,
    })
    .where(eq(revisions.id, revisionId));
}

/** How many submissions from outside are still waiting for review. */
export async function countOpenExternalRevisions(): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(revisions)
    .where(and(eq(revisions.source, "external"), eq(revisions.status, "pending")));
  return row?.n ?? 0;
}

/**
 * Replaces a resource's secret update link. The old link stops working at once.
 * Use it when a link may have reached someone it should not have.
 */
export async function regenerateEditToken(resourceId: string): Promise<void> {
  await db
    .update(resources)
    .set({ editToken: randomBytes(24).toString("base64url"), updatedAt: new Date() })
    .where(eq(resources.id, resourceId));
}

/** Hides or shows a whole resource without deleting anything. */
export async function setResourceActive(resourceId: string, active: boolean): Promise<void> {
  await db
    .update(resources)
    .set({ isActive: active, updatedAt: new Date() })
    .where(eq(resources.id, resourceId));
}

/** Hides or shows one service without deleting anything. */
export async function setServiceActive(serviceId: string, active: boolean): Promise<void> {
  await db.update(services).set({ isActive: active }).where(eq(services.id, serviceId));
}

/**
 * What an organisation sees when it opens its update link: the published
 * information for one resource, without any internal field.
 */
export async function getEditableResourceByToken(
  token: string,
): Promise<{ resourceId: string; input: ResourceInput } | null> {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const [row] = await db
    .select({ id: resources.id })
    .from(resources)
    .where(eq(resources.editToken, token))
    .limit(1);
  if (!row) return null;
  const live = await loadLiveResource(row.id);
  if (!live) return null;
  return { resourceId: row.id, input: stripInternalFields(liveToInput(live)) };
}
