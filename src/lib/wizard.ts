import { fold } from "@/lib/resource-list";

/** The steps of the form for organisations, and the small rules that drive them. Pure, so they can be tested. */

export const wizardSteps = ["lookup", "entity", "services", "details", "send"] as const;
export type WizardStep = (typeof wizardSteps)[number];

/** The steps a person goes through. An organisation with its own link is already known, so it skips the search. */
export function stepsFor(withLookup: boolean): WizardStep[] {
  return withLookup ? [...wizardSteps] : wizardSteps.filter((step) => step !== "lookup");
}

/** Which step holds the field with this id ("f-name", "f-services-0-hours-1-opens"). */
export function stepForField(fieldId: string): WizardStep {
  // Which services are offered is chosen on one step; the options of each one are on the next.
  if (fieldId === SERVICE_PICKER_ID || fieldId === "f-services") return "services";
  if (fieldId.startsWith("f-services-")) return "details";
  if (fieldId.startsWith("submitter")) return "send";
  return "entity";
}

/** The id of the list where an organisation ticks the services it offers. */
export const SERVICE_PICKER_ID = "service-picker";

/**
 * Ticking or unticking a service type. Ticking adds a blank service of that type,
 * reusing a service that has no type yet; unticking removes every service of that type.
 */
export function toggleServiceType<T extends { type: string }>(services: T[], type: string, blank: () => T): T[] {
  if (services.some((service) => service.type === type)) return services.filter((service) => service.type !== type);
  const untyped = services.findIndex((service) => service.type === "");
  if (untyped >= 0) return services.map((service, index) => (index === untyped ? { ...service, type } : service));
  return [...services, { ...blank(), type }];
}

export type LookupEntry = { name: string; address: string };

export const LOOKUP_MIN_LENGTH = 3;

/** Published organisations whose name contains what was typed, ignoring accents and case. Nothing until three letters. */
export function lookupMatches(entries: LookupEntry[], query: string, limit = 6): LookupEntry[] {
  const wanted = fold(query);
  if (wanted.length < LOOKUP_MIN_LENGTH) return [];
  return entries.filter((entry) => fold(entry.name).includes(wanted)).slice(0, limit);
}
