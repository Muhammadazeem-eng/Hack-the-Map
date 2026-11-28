import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import { serviceTypeSeeds } from "@/data/service-types";
import { hashPassword } from "@/lib/password";
import { publishRevision, saveRevision } from "@/lib/revisions";
import { db, pool } from "./index";
import { resources, serviceTypes, staffUsers } from "./schema";
import type { ResourceInputRaw } from "@/lib/validation/resource";
import { seedResources } from "./seed-data";
import { DEFAULT_SEED_FILE, parseSeedFile, unknownServiceTypes } from "./seed-file";

/**
 * Loads reference data. Safe to run more than once.
 * Run with `npm run db:seed`, or `npm run db:seed -- path/to/seed.json`.
 * Resources come from the shared seed file when it exists, and from
 * src/db/seed-data.ts otherwise.
 */
async function seedServiceTypes() {
  const rows = serviceTypeSeeds.map((type, index) => ({ ...type, sortOrder: index }));
  await db
    .insert(serviceTypes)
    .values(rows)
    .onConflictDoUpdate({
      target: serviceTypes.slug,
      set: {
        name: sql`excluded.name`,
        icon: sql`excluded.icon`,
        alwaysVisible: sql`excluded.always_visible`,
        sortOrder: sql`excluded.sort_order`,
      },
    });
  console.log(`Service types: ${rows.length}`);
}

async function seedStaffUser() {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("Staff account: skipped. Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to create one.");
    return;
  }
  if (password.length < 12) {
    throw new Error("SEED_ADMIN_PASSWORD must be at least 12 characters.");
  }

  // An existing account keeps its password, so re-running the seed never resets it.
  const inserted = await db
    .insert(staffUsers)
    .values({ email, name: "Equipo Arrels", passwordHash: await hashPassword(password) })
    .onConflictDoNothing({ target: staffUsers.email })
    .returning({ id: staffUsers.id });
  console.log(inserted.length ? "Staff account: created" : "Staff account: already exists");
}

async function loadSeedResources(): Promise<{ label: string; resources: ResourceInputRaw[] }> {
  const requested = process.argv[2];
  const filePath = path.resolve(requested ?? DEFAULT_SEED_FILE);
  if (!existsSync(filePath)) {
    // A path given on the command line must exist; the default file is optional.
    if (requested) throw new Error(`Seed file not found: ${requested}`);
    return { label: "src/db/seed-data.ts", resources: seedResources };
  }
  const file = parseSeedFile(JSON.parse(await readFile(filePath, "utf8")));
  return { label: `${path.relative(process.cwd(), filePath)} (${file.generatedAt})`, resources: file.resources };
}

/**
 * Loads the demo resources through the same path the back office uses:
 * save a revision, then validate it. Resources that already exist are skipped.
 */
async function seedDemoResources() {
  const { label, resources: source } = await loadSeedResources();
  console.log(`Resources from ${label}: ${source.length}`);

  // Check every resource before writing any, so a bad file does not leave half a seed behind.
  const unknown = unknownServiceTypes(source, serviceTypeSeeds.map((type) => type.slug));
  if (unknown.length) throw new Error(`Unknown service types in seed data: ${unknown.join(", ")}`);

  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const [staff] = email
    ? await db.select({ id: staffUsers.id }).from(staffUsers).where(eq(staffUsers.email, email)).limit(1)
    : [];
  if (!staff) {
    console.log("Resources: skipped. A staff account is needed to validate them.");
    return;
  }

  const existing = new Set((await db.select({ name: resources.name }).from(resources)).map((r) => r.name));
  let created = 0;
  for (const resource of source) {
    if (existing.has(resource.name)) continue;
    const revision = await saveRevision(resource, { status: "pending", source: "staff", staffId: staff.id });
    await publishRevision(revision.id, staff.id);
    created += 1;
  }
  console.log(`Resources: ${created} created, ${source.length - created} already there`);

  // Older seed data used other names for some places. The seed never deletes, so point them out.
  const names = new Set(source.map((resource) => resource.name));
  const others = [...existing].filter((name) => !names.has(name));
  if (others.length) {
    console.log(
      `Note: ${others.length} resources in the database are not in this seed data. ` +
        `If they are duplicates from an older seed, deactivate them in the back office:\n  ${others.join("\n  ")}`,
    );
  }
}

async function main() {
  await seedServiceTypes();
  await seedStaffUser();
  await seedDemoResources();
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
