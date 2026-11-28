import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import { serviceTypeSeeds } from "@/data/service-types";
import { hashPassword } from "@/lib/password";
import { publishRevision, saveRevision, setResourceActive } from "@/lib/revisions";
import { db, pool } from "./index";
import { resources, serviceTypes, staffUsers } from "./schema";
import type { ResourceInputRaw } from "@/lib/validation/resource";
import { seedResources } from "./seed-data";
import { DEFAULT_SEED_FILE, parseSeedFile, replacedBuiltInNames, unknownServiceTypes } from "./seed-file";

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

  // Optional second account that can enter data but not publish.
  const editorEmail = process.env.SEED_EDITOR_EMAIL?.trim().toLowerCase();
  const editorPassword = process.env.SEED_EDITOR_PASSWORD;
  if (!editorEmail || !editorPassword) return;
  if (editorPassword.length < 12) throw new Error("SEED_EDITOR_PASSWORD must be at least 12 characters.");
  const editor = await db
    .insert(staffUsers)
    .values({ email: editorEmail, name: "Edición Arrels", role: "editor", passwordHash: await hashPassword(editorPassword) })
    .onConflictDoNothing({ target: staffUsers.email })
    .returning({ id: staffUsers.id });
  console.log(editor.length ? "Editor account: created" : "Editor account: already exists");
}

async function loadSeedResources(): Promise<{ label: string; resources: ResourceInputRaw[]; fromFile: boolean }> {
  const requested = process.argv[2];
  const filePath = path.resolve(requested ?? DEFAULT_SEED_FILE);
  if (!existsSync(filePath)) {
    // A path given on the command line must exist; the default file is optional.
    if (requested) throw new Error(`Seed file not found: ${requested}`);
    return { label: "src/db/seed-data.ts", resources: seedResources, fromFile: false };
  }
  const file = parseSeedFile(JSON.parse(await readFile(filePath, "utf8")));
  return { label: `${path.relative(process.cwd(), filePath)} (${file.generatedAt})`, resources: file.resources, fromFile: true };
}

/**
 * Loads the demo resources through the same path the back office uses:
 * save a revision, then validate it. Resources that already exist are skipped.
 * When the seed file is loaded, the built-in demo resources it replaces are deactivated.
 */
async function seedDemoResources() {
  const { label, resources: source, fromFile } = await loadSeedResources();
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

  const live = await db.select({ id: resources.id, name: resources.name, isActive: resources.isActive }).from(resources);
  const existing = new Set(live.map((r) => r.name));
  let created = 0;
  for (const resource of source) {
    if (existing.has(resource.name)) continue;
    const revision = await saveRevision(resource, { status: "pending", source: "staff", staffId: staff.id });
    await publishRevision(revision.id, staff.id);
    created += 1;
  }
  console.log(`Resources: ${created} created, ${source.length - created} already there`);

  // The built-in demo data names some places differently from the seed file. Deactivate
  // rather than delete, so their revision history stays and staff can reactivate them.
  const replaced = new Set(fromFile ? replacedBuiltInNames(seedResources, source) : []);
  let deactivated = 0;
  for (const row of live) {
    if (!replaced.has(row.name) || !row.isActive) continue;
    await setResourceActive(row.id, false);
    deactivated += 1;
  }
  if (fromFile) console.log(`Resources: ${deactivated} duplicates from the built-in demo data deactivated`);

  // Anything else not in the seed data was added by people, not by a seed. Leave it alone.
  const names = new Set(source.map((resource) => resource.name));
  const others = live.map((r) => r.name).filter((name) => !names.has(name) && !replaced.has(name));
  if (others.length) {
    console.log(`Left unchanged: ${others.length} resources that are not in the seed data:\n  ${others.join("\n  ")}`);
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
