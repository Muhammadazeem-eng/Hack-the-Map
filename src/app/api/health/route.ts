import { sql } from "drizzle-orm";
import { connection } from "next/server";
import { db } from "@/db";

// Confirms the app can reach Postgres. Returns no data about the database itself.
export async function GET() {
  // Run at request time, not while the build prerenders.
  await connection();

  try {
    const result = await db.execute<{ now: string }>(sql`select now() as now`);
    return Response.json({ ok: true, databaseTime: result.rows[0].now });
  } catch {
    return Response.json({ ok: false }, { status: 503 });
  }
}
