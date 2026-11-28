import { districtSlugs, type DistrictSlug } from "@/data/districts";
import { serviceTypeSeeds } from "@/data/service-types";
import type { PublicResource } from "@/lib/guide/public-resource";

/** What a person has chosen to see. Empty lists mean "everything". */
export type GuideFilters = { types: string[]; districts: DistrictSlug[] };
export type GuideView = "list" | "map";

export type Guide = {
  /** Shown whatever filters are selected. */
  socialServices: PublicResource[];
  /** Resources that fit the filters, without the Social Services ones above. */
  matches: PublicResource[];
};

export type NumberedResource = { number: number; kind: "social" | "match"; resource: PublicResource };

type Params = Record<string, string | string[] | undefined>;

const knownTypes = new Set(serviceTypeSeeds.map((type) => type.slug));
const knownDistricts = new Set<string>(districtSlugs);

function listParam(value: string | string[] | undefined): string[] {
  const joined = Array.isArray(value) ? value.join(",") : (value ?? "");
  return [...new Set(joined.split(",").map((part) => part.trim()).filter(Boolean))];
}

/** Reads filters from the address. Unknown values are ignored, never an error. */
export function parseFilters(params: Params): GuideFilters {
  return {
    types: listParam(params.types).filter((slug) => knownTypes.has(slug)),
    districts: listParam(params.districts).filter((slug): slug is DistrictSlug => knownDistricts.has(slug)),
  };
}

export function parseView(params: Params): GuideView {
  return params.view === "map" ? "map" : "list";
}

/** The query string for a set of filters, starting with "?" or empty. */
export function filtersToQuery(filters: GuideFilters, extra: Record<string, string | undefined> = {}): string {
  const query = new URLSearchParams();
  if (filters.types.length) query.set("types", filters.types.join(","));
  if (filters.districts.length) query.set("districts", filters.districts.join(","));
  for (const [key, value] of Object.entries(extra)) {
    if (value) query.set(key, value);
  }
  const text = query.toString().replaceAll("%2C", ",");
  return text ? `?${text}` : "";
}

export function toggleType(filters: GuideFilters, slug: string): GuideFilters {
  const types = filters.types.includes(slug)
    ? filters.types.filter((item) => item !== slug)
    : [...filters.types, slug];
  return { ...filters, types };
}

export function toggleDistrict(filters: GuideFilters, slug: DistrictSlug): GuideFilters {
  const districts = filters.districts.includes(slug)
    ? filters.districts.filter((item) => item !== slug)
    : [...filters.districts, slug];
  return { ...filters, districts };
}

export function hasFilters(filters: GuideFilters): boolean {
  return filters.types.length > 0 || filters.districts.length > 0;
}

/**
 * Applies the filters. Resources in the Social Services block are returned
 * separately and are never filtered out: that is the one rule of the guide
 * that no selection may break.
 */
export function filterGuide(resources: PublicResource[], filters: GuideFilters): Guide {
  const socialServices: PublicResource[] = [];
  const matches: PublicResource[] = [];

  for (const resource of resources) {
    if (resource.services.some((service) => service.type.alwaysVisible)) {
      socialServices.push(resource);
      continue;
    }
    const typeOk =
      filters.types.length === 0 || resource.services.some((service) => filters.types.includes(service.type.slug));
    const districtOk = filters.districts.length === 0 || filters.districts.includes(resource.district);
    if (typeOk && districtOk) matches.push(resource);
  }
  return { socialServices, matches };
}

/**
 * One numbering for the list, the map and the PDF, so "7" always means the
 * same place. Social Services come first.
 */
export function numberGuide(guide: Guide): NumberedResource[] {
  const social = guide.socialServices.map((resource, index) => ({
    number: index + 1,
    kind: "social" as const,
    resource,
  }));
  const matches = guide.matches.map((resource, index) => ({
    number: social.length + index + 1,
    kind: "match" as const,
    resource,
  }));
  return [...social, ...matches];
}
