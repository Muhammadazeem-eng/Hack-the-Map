"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import admin from "@/i18n/admin.es.json";
import { requireStaff } from "@/lib/auth";
import { liveToInput } from "@/lib/resource-mapping";
import { loadLiveResource, saveRevision } from "@/lib/revisions";

const callSchema = z.object({
  resourceId: z.uuid(),
  contact: z.string().trim().max(200),
  outcome: z.enum(["same", "changes"]),
});

export type CallResult = { error?: string };

/**
 * Notes a phone call with an organisation. "Nothing changed" becomes a pending
 * revision with the published content, so a reviewer confirms it and the review
 * date is renewed through the usual workflow. Nothing becomes public here.
 */
export async function registerCallAction(_previous: CallResult, formData: FormData): Promise<CallResult> {
  const session = await requireStaff();
  const parsed = callSchema.safeParse({
    resourceId: formData.get("resourceId"),
    contact: String(formData.get("contact") ?? ""),
    outcome: formData.get("outcome"),
  });
  if (!parsed.success) return { error: admin.call.missing };
  const { resourceId, contact, outcome } = parsed.data;

  const live = await loadLiveResource(resourceId);
  if (!live) return { error: admin.call.missing };

  if (outcome === "changes") redirect(`/admin/resources/${resourceId}?saved=callChanges`);

  await saveRevision(liveToInput(live), {
    status: "pending",
    source: "call",
    resourceId,
    staffId: session.staffId,
    submitter: { name: contact, note: admin.call.noteSame },
  });
  redirect("/admin?saved=call");
}
