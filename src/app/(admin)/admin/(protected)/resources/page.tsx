import { CircleCheck, CircleOff, Clock, PencilLine, Plus, Search, TriangleAlert, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import type { ComponentType } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { districtName } from "@/data/districts";
import admin from "@/i18n/admin.es.json";
import { getMenuCounts, listAdminResources } from "@/lib/admin-queries";
import { requireStaff } from "@/lib/auth";
import { cn } from "@/lib/cn";
import { format } from "@/lib/format";
import { filterResources, listFilters, parseListFilter, resourceState, summarise, type ResourceState } from "@/lib/resource-list";
import { ageText } from "@/lib/review-state";

export const metadata: Metadata = { title: admin.resources.heading };

const states: Record<ResourceState, { icon: ComponentType<{ className?: string }>; className: string }> = {
  published: { icon: CircleCheck, className: "bg-success-soft text-success" },
  pending: { icon: Clock, className: "bg-surface text-foreground" },
  expired: { icon: TriangleAlert, className: "bg-primary-soft text-primary" },
  inactive: { icon: CircleOff, className: "border border-dashed border-ink text-muted-foreground" },
};

export default async function ResourcesPage({ searchParams }: PageProps<"/admin/resources">) {
  await requireStaff();
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.slice(0, 100) : "";
  const filter = parseListFilter(params.filter);
  const text = admin.resources;

  const now = new Date();
  const [rows, counts] = await Promise.all([listAdminResources(), getMenuCounts()]);
  const all = rows.map((row) => ({ ...row, districtName: districtName(row.district) }));
  const summary = summarise(all, now);
  const items = filterResources(all, query, filter, now);

  const tiles = [
    { value: summary.published, label: text.tiles.published },
    { value: summary.services, label: text.tiles.services },
    // Everything waiting in the queue, new resources included: the same number as in the menu.
    { value: counts.pending, label: text.tiles.pending, accent: true },
    { value: summary.expired, label: text.tiles.expired, accent: true },
    { value: summary.inactive, label: text.tiles.inactive },
  ];
  const tabCount: Record<string, number | null> = { all: null, published: null, pending: summary.pending, expired: summary.expired, inactive: summary.inactive };
  const tabHref = (value: string) => {
    const search = new URLSearchParams();
    if (query) search.set("q", query);
    if (value !== "all") search.set("filter", value);
    const string = search.toString();
    return string ? `/admin/resources?${string}` : "/admin/resources";
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold">{text.heading}</h1>
          <p className="text-muted-foreground">{text.intro}</p>
        </div>
        <ButtonLink href="/admin/resources/new">
          <Plus aria-hidden="true" className="size-5" />
          {text.new}
        </ButtonLink>
      </div>

      <dl className="grid grid-cols-2 gap-3 md:grid-cols-5">
        {tiles.map((tile) => (
          <div key={tile.label} className="flex flex-col-reverse rounded-lg border-2 border-ink bg-card p-3">
            <dt className="text-base">{tile.label}</dt>
            <dd className={cn("font-heading text-3xl font-bold tabular-nums", tile.accent && tile.value > 0 && "text-primary")}>{tile.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-wrap items-end gap-3">
        <form action="/admin/resources" role="search" className="flex min-w-0 flex-1 basis-80 flex-wrap items-end gap-2">
          {filter === "all" ? null : <input type="hidden" name="filter" value={filter} />}
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <label htmlFor="resource-search" className="font-bold">
              {text.search}
            </label>
            <input
              id="resource-search"
              type="search"
              name="q"
              defaultValue={query}
              maxLength={100}
              className="min-h-11 rounded-md border-2 border-ink bg-card px-3 text-base"
            />
          </div>
          <Button type="submit" variant="secondary">
            <Search aria-hidden="true" className="size-5" />
            {text.searchButton}
          </Button>
          {query ? (
            <Link href={filter === "all" ? "/admin/resources" : `/admin/resources?filter=${filter}`} className="inline-flex min-h-11 items-center gap-1 font-bold underline">
              <X aria-hidden="true" className="size-5" />
              {text.clearSearch}
            </Link>
          ) : null}
        </form>
      </div>

      <nav aria-label={text.status}>
        <ul className="flex flex-wrap gap-2">
          {listFilters.map((value) => {
            const on = value === filter;
            const count = tabCount[value];
            return (
              <li key={value}>
                <Link
                  href={tabHref(value)}
                  aria-current={on ? "true" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center rounded-md border-2 border-ink px-3 font-bold",
                    on ? "bg-ink text-on-ink" : "bg-card hover:bg-surface",
                  )}
                >
                  {text.filters[value]}
                  {count === null ? "" : ` · ${count}`}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {items.length === 0 ? (
        <p className="rounded-lg border-2 border-dashed border-ink bg-card p-4">{all.length === 0 ? text.empty : text.none}</p>
      ) : (
        <div className="overflow-hidden rounded-lg border-2 border-ink bg-card">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">{text.heading}</caption>
            <thead className="bg-ink text-base uppercase tracking-wide text-on-ink">
              <tr>
                <th scope="col" className="px-3 py-2">{text.name}</th>
                <th scope="col" className="hidden px-3 py-2 md:table-cell">{text.district}</th>
                <th scope="col" className="hidden px-3 py-2 xl:table-cell">{text.services}</th>
                <th scope="col" className="px-3 py-2">{text.status}</th>
                <th scope="col" className="hidden px-3 py-2 md:table-cell">{text.lastReview}</th>
                <th scope="col" className="px-3 py-2">
                  <span className="sr-only">{text.edit}</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const state = resourceState(item, now);
                const { icon: Icon, className } = states[state];
                return (
                  <tr key={item.id} className="border-t border-border-soft align-middle">
                    <th scope="row" className="px-3 py-2 font-bold">{item.name}</th>
                    <td className="hidden px-3 py-2 text-muted-foreground md:table-cell">{item.districtName}</td>
                    <td className="hidden px-3 py-2 text-base text-muted-foreground xl:table-cell">{item.serviceNames.join(", ")}</td>
                    <td className="px-3 py-2">
                      <span className={cn("inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-base font-bold", className)}>
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        {text.states[state]}
                      </span>
                    </td>
                    <td className="hidden px-3 py-2 text-muted-foreground md:table-cell">
                      {item.lastReviewedAt ? ageText(item.lastReviewedAt, now) : text.never}
                    </td>
                    <td className="px-2 py-1 text-right">
                      <Link
                        href={`/admin/resources/${item.id}`}
                        className="inline-flex size-11 items-center justify-center rounded-md border-2 border-ink hover:bg-surface"
                      >
                        <PencilLine aria-hidden="true" className="size-5" />
                        <span className="sr-only">
                          {text.edit}: {item.name}
                        </span>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="text-base text-muted-foreground">{format(text.showing, { shown: items.length, total: all.length })}</p>
    </div>
  );
}
