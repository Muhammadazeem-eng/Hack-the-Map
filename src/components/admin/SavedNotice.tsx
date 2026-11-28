import { CircleCheck } from "lucide-react";
import admin from "@/i18n/admin.es.json";

const messages: Record<string, string> = admin.saved;

/** Confirmation shown after a save, taken from the ?saved= value in the address. */
export function SavedNotice({ saved }: { saved: string | string[] | undefined }) {
  const message = typeof saved === "string" ? messages[saved] : undefined;
  if (!message) return null;
  return (
    <p role="status" className="flex items-start gap-2 rounded-2xl border-2 border-success bg-card p-4 font-bold text-success">
      <CircleCheck aria-hidden="true" className="mt-0.5 size-6 shrink-0" />
      <span>{message}</span>
    </p>
  );
}
