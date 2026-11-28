import admin from "@/i18n/admin.es.json";
import { districtName } from "@/data/districts";
import { listExportRows } from "@/lib/admin-queries";
import { getSession } from "@/lib/auth";
import { toCsv } from "@/lib/csv";
import { hoursSummary } from "@/lib/guide/hours";

/**
 * The guide as a spreadsheet, for staff only. A download needs a route handler;
 * it reads and changes nothing. Internal notes and contact people are left out,
 * so the file can be shared more freely than the back office itself.
 */
export async function GET() {
  if (!(await getSession())) return new Response(null, { status: 401 });

  const text = admin.export;
  const rows = await listExportRows();
  const csv = toCsv(
    text.columns,
    rows.map((row) => [
      row.name,
      row.address,
      row.postalCode,
      districtName(row.district),
      row.phone,
      row.email,
      row.website,
      row.resourceActive ? text.yes : text.no,
      row.lastReviewedAt ? row.lastReviewedAt.toISOString().slice(0, 10) : "",
      row.service.es,
      row.serviceActive ? text.yes : text.no,
      hoursSummary(row.hours, text.days),
      row.hoursNote?.es ?? "",
      row.requiresAppointment ? text.yes : text.no,
      text.women[row.womenSpecific],
      text.pets[row.petsPolicy],
    ]),
  );
  const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid" }).format(new Date());
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="guia-de-calle-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
