"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import form from "@/i18n/form.es.json";
import { issuesToErrors, type FormResult } from "@/lib/form-state";
import { isLocale } from "@/lib/i18n";
import { getEditableResourceByToken, RevisionError, saveRevision } from "@/lib/revisions";
import { resourceInputSchema } from "@/lib/validation/resource";

const submitter = z.object({
  name: z.string().trim().max(200),
  email: z.union([z.literal(""), z.email().max(200)]),
  note: z.string().trim().max(2000),
});

/**
 * The form for outside organisations. No sign-in is needed, so this action can
 * do exactly one thing: store a pending revision. The status and the source are
 * fixed here, and the resource is found from the secret link, never from an id
 * in the request.
 */
export async function submitExternalAction(_previous: FormResult, formData: FormData): Promise<FormResult> {
  const locale = String(formData.get("locale") ?? "es");
  const thanks = `/${isLocale(locale) ? locale : "es"}/submit/thanks`;

  // Honeypot: a person never fills this field. Pretend it worked and store nothing.
  if (String(formData.get("company_url") ?? "") !== "") redirect(thanks);

  let raw: unknown;
  try {
    raw = JSON.parse(String(formData.get("payload") ?? ""));
  } catch {
    return { formError: form.errors.generic };
  }
  const parsed = resourceInputSchema.safeParse(raw);
  if (!parsed.success) return { errors: issuesToErrors(parsed.error.issues) };

  const who = submitter.safeParse({
    name: String(formData.get("submitterName") ?? ""),
    email: String(formData.get("submitterEmail") ?? "").trim(),
    note: String(formData.get("submitterNote") ?? ""),
  });
  if (!who.success) return { errors: [{ path: "submitterEmail", message: form.errors.email }] };

  let resourceId: string | undefined;
  const token = String(formData.get("token") ?? "");
  if (token) {
    const target = await getEditableResourceByToken(token);
    if (!target) return { formError: form.errors.notFound };
    resourceId = target.resourceId;
  }

  try {
    await saveRevision(parsed.data, {
      status: "pending",
      source: "external",
      resourceId,
      submitter: who.data,
    });
  } catch (error) {
    if (error instanceof RevisionError && error.code === "unknown_type") {
      return { formError: form.errors.unknownType };
    }
    console.error("submitExternalAction failed", error);
    return { formError: form.errors.generic };
  }

  redirect(thanks);
}
