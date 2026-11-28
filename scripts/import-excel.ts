import { eq } from "drizzle-orm";
import { db, pool } from "../src/db";
import { resources, revisions } from "../src/db/schema";
import { saveRevision } from "../src/lib/revisions";
import { resourceInputSchema } from "../src/lib/validation/resource";
import { latestPerOrganisation, mapJotformRow } from "./jotform-mapping";
import { readFirstSheet } from "./xlsx";

/**
 * Loads Arrels' Jotform export into the review queue.
 *
 *   npm run db:import-excel -- "/path/to/BDD Recursos - Guia de carrer.xlsx"
 *
 * Every row becomes a PENDING revision. Nothing is published: staff review each
 * entry in the back office and validate it. The file holds personal data, so
 * keep it outside the repository.
 *
 * Safe to run again: organisations that were already imported are skipped.
 */

const IMPORT_MARK = "Importación del Excel (Jotform)";

async function main() {
  const path = process.argv[2];
  if (!path) throw new Error('Give the path to the Excel file: npm run db:import-excel -- "file.xlsx"');

  const [, ...dataRows] = readFirstSheet(path);
  const rows = latestPerOrganisation(dataRows);

  const live = await db.select({ id: resources.id, name: resources.name }).from(resources);
  const liveByName = new Map(live.map((resource) => [resource.name.trim().toLowerCase(), resource.id]));

  const imported = await db
    .select({ payload: revisions.payload })
    .from(revisions)
    .where(eq(revisions.submitterName, IMPORT_MARK));
  const alreadyImported = new Set(imported.map((revision) => revision.payload.name.trim().toLowerCase()));

  const counts = { created: 0, changes: 0, skippedExisting: 0, skippedNoDirectAccess: 0, invalid: 0 };

  for (const row of rows) {
    const mapped = mapJotformRow(row);
    if (!mapped) {
      counts.skippedNoDirectAccess += 1;
      continue;
    }
    const key = mapped.input.name.trim().toLowerCase();
    if (alreadyImported.has(key)) {
      counts.skippedExisting += 1;
      continue;
    }
    const parsed = resourceInputSchema.safeParse(mapped.input);
    if (!parsed.success) {
      counts.invalid += 1;
      console.log(`Invalid, skipped: ${mapped.input.name} (${parsed.error.issues[0]?.path.join(".")})`);
      continue;
    }

    // An organisation that is already in the guide becomes a proposed change to it.
    const resourceId = liveByName.get(key);
    await saveRevision(parsed.data, {
      status: "pending",
      source: "staff",
      resourceId,
      submitter: { name: IMPORT_MARK },
    });
    if (resourceId) counts.changes += 1;
    else counts.created += 1;
  }

  console.log(`Organisations in the file: ${rows.length}`);
  console.log(`Pending revisions created: ${counts.created} new, ${counts.changes} changes to published resources`);
  console.log(`Skipped: ${counts.skippedExisting} already imported, ${counts.skippedNoDirectAccess} without a direct-access service or address, ${counts.invalid} invalid`);
  console.log("Nothing was published. Review the entries at /admin.");
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
