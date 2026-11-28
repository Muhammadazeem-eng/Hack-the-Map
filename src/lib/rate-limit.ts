import "server-only";
import { createHmac } from "node:crypto";
import { sql } from "drizzle-orm";
import { db } from "@/db";

/**
 * Limits how often one client can repeat an action. Counters live in Postgres
 * because the app runs as short-lived serverless functions, where memory is not
 * shared between requests.
 *
 * Nothing identifying is stored: the client address or email is hashed with the
 * server's secret before it is used as a key.
 */

type Limit = { limit: number; windowSeconds: number };

export const limits = {
  /** Password guesses from one address, and against one account. */
  signIn: { limit: 10, windowSeconds: 15 * 60 },
  /** Submissions to the form for organisations from one address. */
  externalForm: { limit: 10, windowSeconds: 60 * 60 },
  /** "Something is wrong" notices from one address. */
  problemReport: { limit: 5, windowSeconds: 60 * 60 },
} satisfies Record<string, Limit>;

/** The caller's address as the hosting platform reports it. */
export function clientAddress(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded || headers.get("x-real-ip")?.trim() || "unknown";
}

export function rateLimitKey(scope: string, identifier: string, secret: string): string {
  const digest = createHmac("sha256", secret).update(identifier.trim().toLowerCase()).digest("base64url");
  return `${scope}:${digest.slice(0, 32)}`;
}

/** Counts one attempt and says whether it is still within the limit. */
export async function withinLimit(scope: string, identifier: string, { limit, windowSeconds }: Limit): Promise<boolean> {
  const secret = process.env.SESSION_SECRET;
  if (!secret) throw new Error("SESSION_SECRET is not set.");
  const key = rateLimitKey(scope, identifier, secret);

  const result = await db.execute<{ count: number }>(sql`
    insert into rate_limits (key, window_start, count) values (${key}, now(), 1)
    on conflict (key) do update set
      count = case when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}) then 1 else rate_limits.count + 1 end,
      window_start = case when rate_limits.window_start < now() - make_interval(secs => ${windowSeconds}) then now() else rate_limits.window_start end
    returning count
  `);

  // Now and then, clear out counters nobody has touched for a day.
  if (Math.random() < 0.02) {
    await db.execute(sql`delete from rate_limits where window_start < now() - interval '1 day'`);
  }
  return Number(result.rows[0]?.count ?? 1) <= limit;
}
