"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import form from "@/i18n/form.es.json";
import { countReviewers, getRevisionAuthor } from "@/lib/admin-queries";
import { requireReviewer, requireStaff } from "@/lib/auth";
import { canValidate } from "@/lib/permissions";
import { issuesToErrors, type FormResult } from "@/lib/form-state";
import { refreshGuide } from "@/lib/guide/cache";
import {
  publishRevision,
  regenerateEditToken,
  rejectRevision,
  RevisionError,
  saveRevision,
  setResourceActive,
  setServiceActive,
} from "@/lib/revisions";
import { resourceInputSchema } from "@/lib/validation/resource";

const optionalId = z.preprocess((value) => (value === "" || value === null ? undefined : value), z.uuid().optional());

const saveMeta = z.object({
  intent: z.enum(["draft", "pending", "publish"]),
  resourceId: optionalId,
  revisionId: optionalId,
});

function revisionMessage(error: unknown): string {
  if (error instanceof RevisionError) {
    if (error.code === "already_reviewed") return form.errors.alreadyReviewed;
    if (error.code === "unknown_type") return form.errors.unknownType;
    return form.errors.notFound;
  }
  return form.errors.generic;
}

/** Saves the resource form as a draft, sends it to review, or validates and publishes it. */
export async function saveResourceAction(_previous: FormResult, formData: FormData): Promise<FormResult> {
  const session = await requireStaff();

  const meta = saveMeta.safeParse({
    intent: formData.get("intent"),
    resourceId: formData.get("resourceId"),
    revisionId: formData.get("revisionId"),
  });
  if (!meta.success) return { formError: form.errors.generic };

  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { formError: form.errors.generic };
  }
  const parsed = resourceInputSchema.safeParse(raw);
  if (!parsed.success) return { errors: issuesToErrors(parsed.error.issues) };

  const { intent, resourceId, revisionId } = meta.data;
  if (intent === "publish") {
    // A new revision is the caller's own; an existing one belongs to whoever wrote it.
    const createdBy = revisionId ? await getRevisionAuthor(revisionId) : session.staffId;
    if (!canValidate(session, { createdBy }, await countReviewers())) return { formError: form.errors.cannotValidate };
  }
  let destination: string;
  try {
    const revision = await saveRevision(parsed.data, {
      status: intent === "draft" ? "draft" : "pending",
      source: "staff",
      resourceId,
      revisionId,
      staffId: session.staffId,
    });

    if (intent === "publish") {
      const published = await publishRevision(revision.id, session.staffId);
      refreshGuide();
      destination = `/admin/resources/${published.resourceId}?saved=published`;
    } else {
      destination = `/admin?saved=${intent}`;
    }
  } catch (error) {
    if (!(error instanceof RevisionError)) console.error("saveResourceAction failed", error);
    return { formError: revisionMessage(error) };
  }

  // redirect() works by throwing, so it must stay outside the try block.
  redirect(destination);
}

export async function rejectRevisionAction(formData: FormData): Promise<void> {
  const session = await requireReviewer();
  const revisionId = z.uuid().parse(formData.get("revisionId"));
  const note = String(formData.get("note") ?? "");
  try {
    await rejectRevision(revisionId, session.staffId, note);
  } catch (error) {
    if (!(error instanceof RevisionError)) throw error;
    // Already reviewed by someone else: nothing to do.
  }
  redirect("/admin?saved=rejected");
}

export async function setResourceActiveAction(formData: FormData): Promise<void> {
  await requireReviewer();
  const resourceId = z.uuid().parse(formData.get("resourceId"));
  const active = formData.get("active") === "true";
  await setResourceActive(resourceId, active);
  refreshGuide();
  redirect(`/admin/resources/${resourceId}?saved=${active ? "activated" : "deactivated"}`);
}

/** Issues a new secret update link for a resource and cancels the old one. */
export async function regenerateLinkAction(formData: FormData): Promise<void> {
  await requireReviewer();
  const resourceId = z.uuid().parse(formData.get("resourceId"));
  await regenerateEditToken(resourceId);
  redirect(`/admin/resources/${resourceId}?saved=link`);
}

export async function setServiceActiveAction(formData: FormData): Promise<void> {
  await requireReviewer();
  const resourceId = z.uuid().parse(formData.get("resourceId"));
  const serviceId = z.uuid().parse(formData.get("serviceId"));
  const active = formData.get("active") === "true";
  await setServiceActive(serviceId, active);
  refreshGuide();
  redirect(`/admin/resources/${resourceId}?saved=${active ? "activated" : "deactivated"}`);
}
