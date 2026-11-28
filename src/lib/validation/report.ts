import { z } from "zod";
import { reportKinds } from "@/lib/types";

export const REPORT_MESSAGE_MAX = 500;

/** A notice from a visitor that something about a resource is wrong. */
export const reportInputSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]{1,90}$/),
  kind: z.enum(reportKinds),
  message: z
    .string()
    .trim()
    .max(REPORT_MESSAGE_MAX)
    // Control characters have no place in a short note.
    .transform((text) => text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "")),
});

export type ReportInput = z.infer<typeof reportInputSchema>;
