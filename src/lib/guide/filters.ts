import { districts as allDistricts, districtSlugs, type DistrictSlug } from "@/data/districts";
import { isNeedSlug, typesForNeeds } from "@/data/needs";
import { serviceTypeSeeds } from "@/data/service-types";
import { resourceStatus, type Moment } from "@/lib/guide/open-now";
import type { FilterableResource, PublicResource } from "@/lib/guide/public-resource";

/**
 * What a person has chosen to see. Empty lists and unset flags mean "everything".
 * `needs` are the eight public categories; `types` are the detailed service
 * types, kept so older links and the back office still work.
 */
export type GuideFilters = {
  types: string[];
  districts: DistrictSlug[];
  needs?: string[];
  /** Only places with a service or space for women. */
  women?: boolean;
  /** Only places a person can go to with their pet (inside or left at the door). */
  pets?: boolean;
  /** Only places that are open at this moment. */
  open?: boolean;
  /** Specific resources, by slug: used to print a single one. */
  only?: string[];
};

export type GuideView = "list" | "map";

export type Guide<T = PublicResource> = {
  /** Shown whatever filters are selected. */
  socialServices: T[];
  /** Resources that fit the filters, without the Social Services ones above. */
  matches: T[];
};

export type NumberedResource = { number: number; kind: "social" | "match"; resource: PublicResource };

type Params = Record<string, string | string[] | undefined>;

const knownTypes = new Set(serviceTypeSeeds.map((type) => type.slug));
const knownDistricts = new Set<string>(districtSlugs);

function listParam(value: string | string[] | undefined): string[] {
  const joined = Array.isArray(value) ? value.join(",") : (value ?? "");
  return [...new Set(joined.split(",").map((part) => part.trim()).filter(Boolean))];
}

const flag = (value: string | string[] | undefined) => value === "1" || value === "true";

/** Reads filters from the address. Unknown values are ignored, never an error. */
export function parseFilters(params: Params): GuideFilters {
  return {
    needs: listParam(params.needs).filter(isNeedSlug),
    types: listParam(params.types).filter((slug) => knownTypes.has(slug)),
    districts: listParam(params.districts).filter((slug): slug is DistrictSlug => knownDistricts.has(slug)),
    women: flag(params.women),
    pets: flag(params.pets),
    open: flag(params.open),
    only: listParam(params.only).filter((slug) => /^[a-z0-9-]{1,90}$/.test(slug)).slice(0, 50),
  };
}

export function parseView(params: Params): GuideView {
  return params.view === "map" ? "map" : "list";
}

/** The query string for a set of filters, starting with "?" or empty. */
export function filtersToQuery(filters: GuideFilters, extra: Record<string, string | undefined> = {}): string {
  const query = new URLSearchParams();
  if (filters.needs?.length) query.set("needs", filters.needs.join(","));
  if (filters.types.length) query.set("types", filters.types.join(","));
  if (filters.districts.length) query.set("districts", filters.districts.join(","));
  if (filters.women) query.set("women", "1");
  if (filters.pets) query.set("pets", "1");
  if (filters.open) query.set("open", "1");
  if (filters.only?.length) query.set("only", filters.only.join(","));
  for (const [key, value] of Object.entries(extra)) {
    if (value) query.set(key, value);
  }
  const text = query.toString().replaceAll("%2C", ",");
  return text ? `?${text}` : "";
}

const toggle = <T,>(list: T[], value: T): T[] => (list.includes(value) ? list.filter((item) => item !== value) : [...list, value]);

export function toggleNeed(filters: GuideFilters, slug: string): GuideFilters {
  return { ...filters, needs: toggle(filters.needs ?? [], slug) };
}

export function toggleType(filters: GuideFilters, slug: string): GuideFilters {
  return { ...filters, types: toggle(filters.types, slug) };
}

export function toggleDistrict(filters: GuideFilters, slug: DistrictSlug): GuideFilters {
  return { ...filters, districts: toggle(filters.districts, slug) };
}

export function hasFilters(filters: GuideFilters): boolean {
  return Boolean(
    filters.types.length ||
      filters.districts.length ||
      filters.needs?.length ||
      filters.women ||
      filters.pets ||
      filters.open ||
      filters.only?.length,
  );
}

/** True when anything at all is selected. The same as hasFilters() now that a zone narrows the list again. */
export const hasSelection = hasFilters;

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

/** The service types being searched for: those of the chosen needs plus any chosen directly. */
export function wantedTypes(filters: GuideFilters): string[] {
  return [...new Set([...typesForNeeds(filters.needs ?? []), ...filters.types])];
}

/**
 * A printed guide must not depend on the minute it was printed, so "open now"
 * is dropped for the PDF. Lists are sorted so the same selection shares a file.
 */
export function printFilters(filters: GuideFilters): GuideFilters {
  return {
    needs: [...(filters.needs ?? [])].sort(),
    types: [...filters.types].sort(),
    districts: [...filters.districts].sort(),
    women: Boolean(filters.women),
    pets: Boolean(filters.pets),
    open: false,
    only: [...(filters.only ?? [])].sort(),
  };
}

/**
 * Applies the filters. Resources in the Social Services block are returned
 * separately and are never filtered out: that is the one rule of the guide
 * that no selection may break. `now` is needed only for the open-now filter.
 */
export function filterGuide<T extends FilterableResource>(resources: T[], filters: GuideFilters, now?: Moment): Guide<T> {
  const socialServices: T[] = [];
  const matches: T[] = [];
  const types = wantedTypes(filters);
  const only = filters.only ?? [];

  for (const resource of resources) {
    // Social Services first: not even a hand-picked selection leaves them out.
    if (resource.services.some((service) => service.type.alwaysVisible)) {
      socialServices.push(resource);
      continue;
    }
    if (only.length) {
      // Printing chosen resources: exactly those, plus Social Services.
      if (only.includes(resource.slug)) matches.push(resource);
      continue;
    }
    const relevant = types.length ? resource.services.filter((service) => types.includes(service.type.slug)) : resource.services;
    if (relevant.length === 0) continue;
    if (filters.districts.length && !filters.districts.includes(resource.district)) continue;
    // The conditions must hold for a service the person is looking for.
    if (filters.women && !relevant.some((service) => service.womenSpecific !== "none")) continue;
    if (filters.pets && !relevant.some((service) => service.petsPolicy === "allowed" || service.petsPolicy === "at_door")) continue;
    if (filters.open && now && resourceStatus(resource, now, types).state !== "open") continue;
    matches.push(resource);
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
