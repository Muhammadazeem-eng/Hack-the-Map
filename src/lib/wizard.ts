import { fold } from "@/lib/resource-list";

/** The steps of the form for organisations, and the small rules that drive them. Pure, so they can be tested. */

export const wizardSteps = ["lookup", "entity", "services", "send"] as const;
export type WizardStep = (typeof wizardSteps)[number];

/** The steps a person goes through. An organisation with its own link is already known, so it skips the search. */
export function stepsFor(withLookup: boolean): WizardStep[] {
  return withLookup ? [...wizardSteps] : wizardSteps.filter((step) => step !== "lookup");
}

/** Which step holds the field with this id ("f-name", "f-services-0-hours-1-opens"). */
export function stepForField(fieldId: string): WizardStep {
  if (fieldId === "f-services" || fieldId.startsWith("f-services-")) return "services";
  if (fieldId.startsWith("submitter")) return "send";
  return "entity";
}

export type LookupEntry = { name: string; address: string };

export const LOOKUP_MIN_LENGTH = 3;

/** Published organisations whose name contains what was typed, ignoring accents and case. Nothing until three letters. */
export function lookupMatches(entries: LookupEntry[], query: string, limit = 6): LookupEntry[] {
  const wanted = fold(query);
  if (wanted.length < LOOKUP_MIN_LENGTH) return [];
  return entries.filter((entry) => fold(entry.name).includes(wanted)).slice(0, limit);
}
