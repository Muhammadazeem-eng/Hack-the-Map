"use server";

import { headers } from "next/headers";
import { getDictionary, isLocale } from "@/lib/i18n";
import { clientAddress, limits, withinLimit } from "@/lib/rate-limit";
import { countOpenReports, createReport } from "@/lib/reports";
import { reportInputSchema } from "@/lib/validation/report";

/** Above this many unread notices, new ones are refused until staff catch up. */
const MAX_OPEN_REPORTS = 500;

export type ReportResult = { status: "idle" } | { status: "sent" } | { status: "error"; message: string };

/**
 * "Something is wrong": a notice from a visitor about one resource. No sign-in
 * is needed, so this action can do exactly one thing: store an open notice for
 * a published resource. It never changes a resource, and it stores nothing
 * about the person who sent it.
 */
export async function reportProblemAction(_previous: ReportResult, formData: FormData): Promise<ReportResult> {
  const locale = String(formData.get("locale") ?? "es");
  const { report } = await getDictionary(isLocale(locale) ? locale : "es");

  // Honeypot: a person never fills this field. Pretend it worked and store nothing.
  if (String(formData.get("company_url") ?? "") !== "") return { status: "sent" };

  const parsed = reportInputSchema.safeParse({
    slug: String(formData.get("slug") ?? ""),
    kind: String(formData.get("kind") ?? ""),
    message: String(formData.get("message") ?? ""),
  });
  if (!parsed.success) {
    const field = parsed.error.issues[0]?.path[0];
    return { status: "error", message: field === "kind" ? report.chooseOne : field === "message" ? report.tooLong : report.failed };
  }

  const address = clientAddress(await headers());
  if (!(await withinLimit("problem-report", address, limits.problemReport))) {
    return { status: "error", message: report.tooMany };
  }
  if ((await countOpenReports()) >= MAX_OPEN_REPORTS) return { status: "error", message: report.tooMany };

  // An unknown or unpublished resource gets the same answer as a stored notice.
  await createReport(parsed.data);
  return { status: "sent" };
}
