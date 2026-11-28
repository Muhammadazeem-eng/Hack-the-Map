import "server-only";
import { eq } from "drizzle-orm";
import { jwtVerify, SignJWT } from "jose";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/db";
import { staffUsers } from "@/db/schema";
import { verifyPassword } from "@/lib/password";
import { canManage } from "@/lib/permissions";
import type { StaffRole } from "@/lib/types";

const COOKIE_NAME = "arrels_session";
const SESSION_HOURS = 8;

export type Session = { staffId: string; name: string; role: StaffRole };

// Hash of a random value nobody knows. Compared against when the email is unknown,
// so both kinds of failure take similar time.
const DUMMY_HASH = "$2b$12$8xuOldxjQMhA2fI8HnUVMuxE7h83dfIPvECS8RRP1UxKtvUD1f.A6";

function secretKey(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET must be set to at least 32 characters.");
  }
  return new TextEncoder().encode(secret);
}

/** Checks the credentials and, when they match, starts a session. */
export async function signIn(email: string, password: string): Promise<boolean> {
  const [user] = await db
    .select({ id: staffUsers.id, name: staffUsers.name, passwordHash: staffUsers.passwordHash })
    .from(staffUsers)
    .where(eq(staffUsers.email, email.trim().toLowerCase()))
    .limit(1);

  const matches = await verifyPassword(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !matches) return false;

  const token = await new SignJWT({ name: user.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_HOURS}h`)
    .sign(secretKey());

  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_HOURS * 60 * 60,
  });
  return true;
}

export async function signOut(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  let staffId: string;
  try {
    const { payload } = await jwtVerify(token, secretKey(), { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string") return null;
    staffId = payload.sub;
  } catch {
    // Expired, tampered with, or signed with an old secret.
    return null;
  }

  // The account is read on every request, so removing a staff member closes
  // their session at once instead of when the cookie expires.
  const [user] = await db
    .select({ id: staffUsers.id, name: staffUsers.name, role: staffUsers.role })
    .from(staffUsers)
    .where(eq(staffUsers.id, staffId))
    .limit(1);
  // The role is read here too, so changing it takes effect on the next request.
  return user ? { staffId: user.id, name: user.name, role: user.role } : null;
}

/**
 * Returns the signed-in staff member or redirects to the sign-in page.
 * Call this at the start of every back office page and every Server Action
 * that changes data.
 */
export async function requireStaff(): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/admin/login");
  return session;
}

/**
 * Like requireStaff(), for actions only a reviewer may take: hiding or showing
 * a resource, replacing an update link, rejecting a proposal, closing a notice.
 */
export async function requireReviewer(): Promise<Session> {
  const session = await requireStaff();
  if (!canManage(session)) redirect("/admin?saved=forbidden");
  return session;
}
