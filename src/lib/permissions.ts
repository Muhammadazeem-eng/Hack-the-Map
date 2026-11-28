import type { StaffRole } from "@/lib/types";

/** Who may do what in the back office. Pure rules, checked again in every Server Action. */

export type Actor = { staffId: string; role: StaffRole };

/** Hiding and showing resources, replacing update links, closing notices, rejecting proposals. */
export function canManage(actor: Actor): boolean {
  return actor.role === "reviewer";
}

/**
 * Validating and publishing. Only a reviewer, and never their own change:
 * a second person looks at everything that becomes public. With a single
 * reviewer on the team that rule would stop all publishing, so it only
 * applies once there is someone else who can validate.
 */
export function canValidate(actor: Actor, revision: { createdBy: string | null }, reviewerCount: number): boolean {
  if (actor.role !== "reviewer") return false;
  if (revision.createdBy === actor.staffId && reviewerCount > 1) return false;
  return true;
}
