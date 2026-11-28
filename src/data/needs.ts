import type { I18nText } from "@/lib/types";

/**
 * The eight needs a person chooses from on the public guide. Each one groups
 * several service types from the database, so staff keep their detailed types
 * and the public sees a short list in plain words.
 *
 * Social Services are not a need: they are always shown. "Other services" has
 * no need either; those resources appear when no need is selected.
 */
export type Need = {
  slug: string;
  name: I18nText;
  /** Name of a lucide-react icon. */
  icon: string;
  /** Slugs of the service types this need covers. */
  types: string[];
};

export const needs: Need[] = [
  { slug: "descansar", name: { es: "Descansar", ca: "Descansar", en: "Rest" }, icon: "BedDouble", types: ["day-rest", "night-shelter"] },
  { slug: "comer", name: { es: "Comer", ca: "Menjar", en: "Eat" }, icon: "Utensils", types: ["food"] },
  { slug: "higiene", name: { es: "Higiene", ca: "Higiene", en: "Wash" }, icon: "ShowerHead", types: ["shower", "clothing-laundry"] },
  { slug: "guardar", name: { es: "Guardar mis cosas", ca: "Guardar les meves coses", en: "Store my things" }, icon: "Luggage", types: ["luggage-storage", "mail-documents"] },
  { slug: "salud", name: { es: "Salud", ca: "Salut", en: "Health" }, icon: "Stethoscope", types: ["health"] },
  { slug: "trabajo", name: { es: "Trabajo", ca: "Feina", en: "Work" }, icon: "Briefcase", types: ["employment"] },
  { slug: "derechos", name: { es: "Mis derechos", ca: "Els meus drets", en: "My rights" }, icon: "Scale", types: ["advice"] },
  { slug: "consumes", name: { es: "Si consumes", ca: "Si consumeixes", en: "If you use drugs" }, icon: "HeartHandshake", types: ["addiction"] },
];

const bySlug = new Map(needs.map((need) => [need.slug, need]));

export function isNeedSlug(value: string): boolean {
  return bySlug.has(value);
}

/** Every service type covered by the given needs. */
export function typesForNeeds(slugs: string[]): string[] {
  return [...new Set(slugs.flatMap((slug) => bySlug.get(slug)?.types ?? []))];
}

/** The needs a set of service types answers, in display order. */
export function needsForTypes(types: string[]): Need[] {
  return needs.filter((need) => need.types.some((type) => types.includes(type)));
}
