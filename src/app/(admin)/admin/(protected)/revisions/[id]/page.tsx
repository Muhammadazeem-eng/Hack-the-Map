import { ArrowLeft, Mail, UserRound } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ResourceForm } from "@/components/admin/ResourceForm";
import { RevisionDiff } from "@/components/admin/RevisionDiff";
import { Button } from "@/components/ui/Button";
import { TextareaField } from "@/components/ui/Field";
import { StatusBadge } from "@/components/ui/StatusBadge";
import admin from "@/i18n/admin.es.json";
import form from "@/i18n/form.es.json";
import { countReviewers, getRevisionForReview, listServiceTypeOptions } from "@/lib/admin-queries";
import { canManage, canValidate } from "@/lib/permissions";
import { requireStaff } from "@/lib/auth";
import { diffInputs } from "@/lib/revision-diff";
import { resourceInputSchema } from "@/lib/validation/resource";
import { rejectRevisionAction, saveResourceAction } from "../../resources/actions";

export const metadata: Metadata = { title: admin.review.heading };

const backLink = "inline-flex min-h-11 items-center gap-2 font-bold text-primary underline";
const card = "flex flex-col gap-4 rounded-2xl border border-border-soft bg-card p-4 shadow-card md:p-6";

export default async function ReviewPage({ params }: PageProps<"/admin/revisions/[id]">) {
  const session = await requireStaff();
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const data = await getRevisionForReview(id);
  if (!data) notFound();
  const { revision, published } = data;

  const proposed = resourceInputSchema.safeParse(revision.payload);
  const isOpen = revision.status === "draft" || revision.status === "pending";
  const serviceTypes = await listServiceTypeOptions();

  const mayPublish = canValidate(session, { createdBy: revision.createdBy }, await countReviewers());
  const intents = [
    { intent: revision.status === "draft" ? "draft" : "pending", label: form.actions.saveChanges },
    ...(revision.status === "draft" ? [{ intent: "pending", label: form.actions.sendToReview }] : []),
    ...(mayPublish ? [{ intent: "publish", label: form.actions.publish, variant: "primary" as const }] : []),
  ];

  const hidden: Record<string, string> = { revisionId: revision.id };
  if (revision.resourceId) hidden.resourceId = revision.resourceId;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin" className={backLink}>
        <ArrowLeft aria-hidden="true" className="size-5" />
        {admin.review.back}
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="font-bold text-primary">{admin.review.heading}</p>
          <h1 className="text-3xl font-bold">{revision.payload.name}</h1>
        </div>
        <StatusBadge status={revision.status} />
      </div>

      {revision.source === "external" || revision.source === "call" ? (
        <section className={card}>
          <h2 className="text-2xl font-bold">{revision.source === "call" ? admin.review.call : admin.review.submitter}</h2>
          <p className="font-bold">{revision.source === "call" ? admin.queue.sourceCall : admin.queue.sourceExternal}</p>
          {revision.submitterName ? (
            <p className="flex items-center gap-2">
              <UserRound aria-hidden="true" className="size-5 shrink-0" />
              {revision.submitterName}
            </p>
          ) : null}
          {revision.submitterEmail ? (
            <p className="flex items-center gap-2">
              <Mail aria-hidden="true" className="size-5 shrink-0" />
              {revision.submitterEmail}
            </p>
          ) : null}
          {revision.submitterNote ? (
            <div>
              <h3 className="font-bold">{revision.source === "call" ? admin.review.callNote : admin.review.submitterNote}</h3>
              <p className="whitespace-pre-wrap">{revision.submitterNote}</p>
            </div>
          ) : null}
        </section>
      ) : null}

      <section className={card}>
        <h2 className="text-2xl font-bold">{admin.review.changes}</h2>
        {published && proposed.success ? (
          <RevisionDiff changes={diffInputs(published, proposed.data)} />
        ) : (
          <p>{admin.review.newResource}</p>
        )}
      </section>

      {isOpen ? (
        <>
          <p className="max-w-prose text-muted-foreground">{admin.review.editBefore}</p>
          <ResourceForm
            mode="staff"
            action={saveResourceAction}
            serviceTypes={serviceTypes}
            initial={proposed.success ? proposed.data : undefined}
            hidden={hidden}
            intents={intents}
          />
          {mayPublish ? null : (
            <p className="rounded-md border-2 border-ink bg-surface p-3 font-bold">
              {session.role === "editor" ? admin.roles.editorNote : admin.roles.reviewNote}
            </p>
          )}
          {canManage(session) ? (
          <section className={card}>
            <h2 className="text-2xl font-bold">{admin.review.rejectHeading}</h2>
            <p className="text-muted-foreground">{admin.review.rejectHint}</p>
            <form action={rejectRevisionAction} className="flex flex-col gap-4">
              <input type="hidden" name="revisionId" value={revision.id} />
              <TextareaField id="reject-note" name="note" label={admin.review.rejectNote} maxLength={2000} />
              <div>
                <Button type="submit" variant="danger">
                  {form.actions.reject}
                </Button>
              </div>
            </form>
          </section>
          ) : null}
        </>
      ) : (
        <p className="font-bold">{admin.review.alreadyReviewed}</p>
      )}
    </div>
  );
}
