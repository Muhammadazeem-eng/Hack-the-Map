import type { DistrictSlug } from "@/data/districts";
import type { I18nText, PetsPolicy, Weekday, WomenSpecific } from "@/lib/types";
import { resourceInputSchema, type ResourceInputRaw } from "@/lib/validation/resource";

/**
 * The shared seed file (`seed-data/arrels-seed-resources.json`). It is handed
 * out within the team and ignored by git, because it is unvalidated draft data.
 * Each resource is a ResourceInputRaw plus `seedId` and `sources`, so it can be
 * loaded through saveRevision() and publishRevision() like any other input.
 */
export type SeedFile = {
  version: 1;
  /** ISO date the file was generated. */
  generatedAt: string;
  description: string;
  resources: SeedResource[];
};

export type SeedResource = {
  /** Stable id across regenerations of the file. Use it to avoid loading a resource twice. */
  seedId: string;
  name: string;
  address: string;
  postalCode?: string;
  district: DistrictSlug;
  lat: number;
  lng: number;
  phone?: string;
  email?: string;
  website?: string;
  howToGetThere?: I18nText;
  notes?: I18nText;
  /** For staff only: import source, open data issues, hours that could not be parsed. */
  internalNotes?: string;
  services: SeedService[];
  sources: SeedSources;
};

export type SeedService = {
  /** Slug of a service type in src/data/service-types.ts. */
  type: string;
  description?: I18nText;
  /** Parsed from the website text. Empty when the text has no clear day and time ranges. */
  hours: SeedHours[];
  /** The original hours text from the website. Always kept, because the parsed hours can be incomplete. */
  hoursNote?: I18nText;
  accessConditions?: I18nText;
  requiresAppointment: boolean;
  appointmentInfo?: I18nText;
  womenSpecific: WomenSpecific;
  womenInfo?: I18nText;
  petsPolicy: PetsPolicy;
};

export type SeedHours = {
  weekday: Weekday;
  /** "HH:MM", 24 hour. */
  opens: string;
  closes: string;
};

/** Where a resource's data came from. Not stored in the database. */
export type SeedSources = {
  /** Slugs of the pages under arrelsfundacio.org/es/guia-practica/ that list it ("index" is the main page). */
  websitePages: string[];
  /** Numbers on the printed map, edition 2026. */
  printNumbers: string[];
  /** Whether the organisation answered the Jotform form in 2026. */
  excel2026: boolean;
  coordinateSource: "cartociudad_geocoded_address" | "google_maps_link" | "manual_approximate";
};

// Compile-time check: a seed resource is accepted wherever a ResourceInputRaw is expected.
const _compatible = (resource: SeedResource): ResourceInputRaw => resource;
void _compatible;

export const DEFAULT_SEED_FILE = "seed-data/arrels-seed-resources.json";

/** Service type slugs used by the resources that are not in `knownSlugs`, sorted, without repeats. */
export function unknownServiceTypes(resources: ResourceInputRaw[], knownSlugs: Iterable<string>): string[] {
  const known = new Set(knownSlugs);
  const unknown = new Set(resources.flatMap((r) => r.services.map((s) => s.type)).filter((type) => !known.has(type)));
  return [...unknown].sort();
}

/**
 * Names from the built-in demo data that the seed file does not contain. Each
 * of these was checked by hand to be listed in the file under another name at
 * the same address, so a database seeded with both would show the place twice.
 */
export function replacedBuiltInNames(builtIn: ResourceInputRaw[], fromFile: ResourceInputRaw[]): string[] {
  const fileNames = new Set(fromFile.map((resource) => resource.name));
  return builtIn.map((resource) => resource.name).filter((name) => !fileNames.has(name));
}

/** Validates a parsed seed file. Throws with the resource name and the first problem found. */
export function parseSeedFile(json: unknown): SeedFile {
  const file = json as Partial<SeedFile>;
  if (file?.version !== 1 || !Array.isArray(file.resources)) {
    throw new Error("Not a seed file: expected { version: 1, resources: [...] }");
  }
  for (const resource of file.resources) {
    const result = resourceInputSchema.safeParse(resource);
    if (!result.success) {
      const issue = result.error.issues[0];
      throw new Error(`${resource?.name ?? "unknown resource"}: ${issue.path.join(".")} ${issue.message}`);
    }
  }
  return file as SeedFile;
}
