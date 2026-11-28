import type { I18nText } from "@/lib/types";

export type ServiceTypeSeed = {
  slug: string;
  name: I18nText;
  /** Name of a lucide-react icon. */
  icon: string;
  alwaysVisible: boolean;
};

/**
 * The thematic blocks of the guide, in display order. Seeded into service_types.
 * Social Services is the one block that stays visible whatever filters are selected.
 */
export const serviceTypeSeeds: ServiceTypeSeed[] = [
  {
    slug: "social-services",
    name: { es: "Servicios sociales", ca: "Serveis socials", en: "Social services" },
    icon: "Landmark",
    alwaysVisible: true,
  },
  {
    slug: "shower",
    name: { es: "Duchas", ca: "Dutxes", en: "Showers" },
    icon: "ShowerHead",
    alwaysVisible: false,
  },
  {
    slug: "food",
    name: { es: "Comida", ca: "Menjar", en: "Food" },
    icon: "Utensils",
    alwaysVisible: false,
  },
  {
    slug: "luggage-storage",
    name: { es: "Consigna", ca: "Consigna", en: "Luggage storage" },
    icon: "Luggage",
    alwaysVisible: false,
  },
  {
    slug: "clothing-laundry",
    name: { es: "Ropa y lavandería", ca: "Roba i bugaderia", en: "Clothes and laundry" },
    icon: "Shirt",
    alwaysVisible: false,
  },
  {
    slug: "day-rest",
    name: { es: "Descansar de día", ca: "Descansar de dia", en: "Daytime rest" },
    icon: "Armchair",
    alwaysVisible: false,
  },
  {
    slug: "night-shelter",
    name: { es: "Dormir", ca: "Dormir", en: "Sleeping" },
    icon: "BedDouble",
    alwaysVisible: false,
  },
  {
    slug: "mail-documents",
    name: { es: "Correo y documentos", ca: "Correu i documents", en: "Mail and documents" },
    icon: "Mail",
    alwaysVisible: false,
  },
  {
    slug: "health",
    name: { es: "Atención sanitaria", ca: "Atenció sanitària", en: "Health care" },
    icon: "Stethoscope",
    alwaysVisible: false,
  },
  {
    slug: "addiction",
    name: { es: "Drogas y adicciones", ca: "Drogues i addiccions", en: "Drugs and addiction" },
    icon: "HeartHandshake",
    alwaysVisible: false,
  },
  {
    slug: "employment",
    name: { es: "Buscar trabajo", ca: "Buscar feina", en: "Finding work" },
    icon: "Briefcase",
    alwaysVisible: false,
  },
  {
    slug: "advice",
    name: { es: "Asesoramiento y derechos", ca: "Assessorament i drets", en: "Advice and rights" },
    icon: "Scale",
    alwaysVisible: false,
  },
  {
    slug: "other",
    name: { es: "Otros servicios", ca: "Altres serveis", en: "Other services" },
    icon: "CircleEllipsis",
    alwaysVisible: false,
  },
];
