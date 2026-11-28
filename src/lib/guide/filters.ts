import { districts as allDistricts, districtSlugs, type DistrictSlug } from "@/data/districts";
import { serviceTypeSeeds } from "@/data/service-types";
import type { PublicResource } from "@/lib/guide/public-resource";

/**
 * What a person has chosen. Service types narrow the results; an empty list
 * means "everything". Districts do not narrow anything: they set the "you are
 * here" point to their centre (see districtCentre), because a position says
 * more than a district boundary. This deviates from the brief on purpose; see
 * PRD.md, F4.
 */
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

/** True when the results are narrowed. Only service types narrow them; districts set a position. */
export function hasFilters(filters: GuideFilters): boolean {
  return filters.types.length > 0;
}

/** True when anything at all is selected, districts included. For "clear filters". */
export function hasSelection(filters: GuideFilters): boolean {
  return filters.types.length > 0 || filters.districts.length > 0;
}

/**
 * The point that stands for the selected districts: the centre of one district,
 * or the mean of the centres of several. Null when none is selected. A plain
 * mean of coordinates is accurate enough across a city.
 */
export function districtCentre(slugs: DistrictSlug[]): { lat: number; lng: number } | null {
  const centres = allDistricts.filter((district) => slugs.includes(district.slug)).map((district) => district.centroid);
  if (centres.length === 0) return null;
  const sum = centres.reduce((total, centre) => ({ lat: total.lat + centre.lat, lng: total.lng + centre.lng }), {
    lat: 0,
    lng: 0,
  });
  return { lat: sum.lat / centres.length, lng: sum.lng / centres.length };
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
    // Districts are deliberately not checked here: they set the position, not the selection.
    const typeOk =
      filters.types.length === 0 || resource.services.some((service) => filters.types.includes(service.type.slug));
    if (typeOk) matches.push(resource);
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
