import { reviewExpired } from "@/lib/review-state";

/** Sorting, counting and searching the back-office list of resources. Pure, so it can be tested. */

export type ListedResource = {
  id: string;
  name: string;
  address: string;
  districtName: string;
  isActive: boolean;
  lastReviewedAt: Date | null;
  serviceNames: string[];
  openRevisions: number;
};

export const listFilters = ["all", "published", "pending", "expired", "inactive"] as const;
export type ListFilter = (typeof listFilters)[number];

export function parseListFilter(value: string | string[] | undefined): ListFilter {
  return listFilters.find((filter) => filter === value) ?? "all";
}

export type ResourceState = "inactive" | "pending" | "expired" | "published";

/** One state per resource, the one that most needs attention. */
export function resourceState(item: ListedResource, now: Date): ResourceState {
  if (!item.isActive) return "inactive";
  if (item.openRevisions > 0) return "pending";
  if (reviewExpired(item.lastReviewedAt, now)) return "expired";
  return "published";
}

export type ListSummary = { published: number; services: number; pending: number; expired: number; inactive: number };

export function summarise(items: ListedResource[], now: Date): ListSummary {
  const active = items.filter((item) => item.isActive);
  return {
    published: active.length,
    services: active.reduce((sum, item) => sum + item.serviceNames.length, 0),
    pending: items.filter((item) => item.openRevisions > 0).length,
    expired: active.filter((item) => reviewExpired(item.lastReviewedAt, now)).length,
    inactive: items.length - active.length,
  };
}

/** Lower case, without accents, so "gracia" finds "Gràcia". */
export function fold(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
}

const order: Record<ResourceState, number> = { pending: 0, expired: 1, published: 2, inactive: 3 };

/** The list for a search text and a filter, with what needs attention first. */
export function filterResources(items: ListedResource[], query: string, filter: ListFilter, now: Date): ListedResource[] {
  const words = fold(query).split(/\s+/).filter(Boolean);
  return items
    .filter((item) => {
      if (filter === "published" && !item.isActive) return false;
      if (filter === "inactive" && item.isActive) return false;
      if (filter === "pending" && item.openRevisions === 0) return false;
      if (filter === "expired" && !(item.isActive && reviewExpired(item.lastReviewedAt, now))) return false;
      if (words.length === 0) return true;
      const haystack = fold([item.name, item.address, item.districtName, ...item.serviceNames].join(" "));
      return words.every((word) => haystack.includes(word));
    })
    .sort((a, b) => order[resourceState(a, now)] - order[resourceState(b, now)] || a.name.localeCompare(b.name, "es"));
}
