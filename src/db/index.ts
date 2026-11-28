import "server-only";
import { parseEnv } from "@neon/env";
import { attachDatabasePool } from "@vercel/functions";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { cleanConnectionString } from "../lib/connection-string";
import neonConfig from "../../neon";
import * as schema from "./schema";

// The app uses the pooled connection string. Migrations and other session-level
// work must use DATABASE_URL_UNPOOLED instead (see drizzle.config.ts).
const { postgres } = parseEnv(neonConfig, ["DATABASE_URL"]);
// A value pasted into a hosting dashboard often carries quotes or spaces.
const connectionString = cleanConnectionString(postgres.databaseUrl);

// Reuse one pool across hot reloads in development so connections are not leaked.
const globalForDb = globalThis as unknown as { pgPool?: Pool };

export const pool =
  globalForDb.pgPool ?? new Pool({ connectionString });

if (process.env.NODE_ENV !== "production") {
  globalForDb.pgPool = pool;
}

// On Vercel this closes idle connections before a function instance is suspended.
// It does nothing elsewhere.
attachDatabasePool(pool);

export const db = drizzle({ client: pool, schema });
