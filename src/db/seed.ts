import { sql } from "drizzle-orm";
import { serviceTypeSeeds } from "@/data/service-types";
import { hashPassword } from "@/lib/password";
import { db, pool } from "./index";
import { serviceTypes, staffUsers } from "./schema";

/**
 * Loads reference data. Safe to run more than once.
 * Run with `npm run db:seed`.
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

async function main() {
  await seedServiceTypes();
  await seedStaffUser();
  // Resources in seed-data.ts are loaded here once publishing exists (PLAN task 8).
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
