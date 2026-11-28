import "server-only";
import { updateTag } from "next/cache";

/** Tag on every cached read of the public guide. */
export const GUIDE_TAG = "guide";

/**
 * Makes the public guide and the PDF show the latest validated data.
 * Call it from a Server Action after publishing, activating or deactivating.
 */
export function refreshGuide(): void {
  updateTag(GUIDE_TAG);
}
