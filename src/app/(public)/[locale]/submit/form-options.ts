import { serviceTypeSeeds } from "@/data/service-types";
import form from "@/i18n/form.es.json";

export const externalServiceTypes = serviceTypeSeeds.map((type) => ({ slug: type.slug, name: type.name.es }));

export const externalIntents = [
  { intent: "pending", label: form.actions.sendToArrels, variant: "primary" as const },
];
