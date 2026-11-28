import { Check, MessageSquareWarning, PencilLine } from "lucide-react";
import type { Metadata } from "next";
import { Button, ButtonLink } from "@/components/ui/Button";
import admin from "@/i18n/admin.es.json";
import { requireStaff } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { format } from "@/lib/format";
import { listOpenReports } from "@/lib/reports";
import { resolveReportAction } from "./actions";

export const metadata: Metadata = { title: admin.reports.heading };

/** Notices from visitors of the guide that something is wrong. */
export default async function ReportsPage() {
  await requireStaff();
  const reports = await listOpenReports();
  const text = admin.reports;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">{text.heading}</h1>
        <p className="max-w-prose text-muted-foreground">{text.intro}</p>
        <p className="font-bold">{reports.length ? format(text.count, { count: reports.length }) : text.empty}</p>
      </div>

      <ul className="flex flex-col gap-3">
        {reports.map((report) => (
          <li key={report.id} className="flex flex-col gap-3 rounded-lg border-2 border-ink bg-card p-4">
            <div className="flex flex-col gap-1">
              <p className="text-xl font-bold">{report.resourceName}</p>
              <p className="flex items-center gap-2 font-bold">
                <MessageSquareWarning aria-hidden="true" className="size-5 shrink-0 text-primary" />
                {text.kinds[report.kind]}
              </p>
              {/* Written by a visitor: shown as plain text. */}
              <p className="whitespace-pre-line break-words">{report.message ?? text.noMessage}</p>
              <p className="text-base text-muted-foreground">{format(text.received, { date: formatDate(report.createdAt) })}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <ButtonLink href={`/admin/resources/${report.resourceId}`} variant="secondary">
                <PencilLine aria-hidden="true" className="size-5" />
                {text.openResource}
              </ButtonLink>
              <form action={resolveReportAction}>
                <input type="hidden" name="reportId" value={report.id} />
                <Button type="submit">
                  <Check aria-hidden="true" className="size-5" />
                  {text.resolve}
                  <span className="sr-only">: {report.resourceName}</span>
                </Button>
              </form>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
