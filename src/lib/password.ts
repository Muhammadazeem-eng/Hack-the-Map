import bcrypt from "bcryptjs";

// Kept apart from auth.ts so scripts can hash a password without loading Next.js.

export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
