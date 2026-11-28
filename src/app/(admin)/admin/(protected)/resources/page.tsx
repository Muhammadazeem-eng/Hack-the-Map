import { Clock, Plus } from "lucide-react";
import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { districtName } from "@/data/districts";
import admin from "@/i18n/admin.es.json";
import { listAdminResources } from "@/lib/admin-queries";
import { requireStaff } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { format } from "@/lib/format";

export const metadata: Metadata = { title: admin.resources.heading };

export default async function ResourcesPage() {
  await requireStaff();
  const items = await listAdminResources();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-2">
          <h1 className="text-3xl font-bold">
            {admin.resources.heading} ({items.length})
          </h1>
          <p className="text-muted-foreground">{admin.resources.intro}</p>
        </div>
        <ButtonLink href="/admin/resources/new">
          <Plus aria-hidden="true" className="size-5" />
          {admin.resources.new}
        </ButtonLink>
      </div>

      {items.length === 0 ? (
        <p className="text-muted-foreground">{admin.resources.empty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border-soft bg-card p-4 shadow-card"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <p className="text-xl font-bold">{item.name}</p>
                <p className="flex flex-wrap gap-x-3 gap-y-1 text-base text-muted-foreground">
                  <span>{districtName(item.district)}</span>
                  <span>
                    {admin.resources.services}: {item.serviceCount}
                  </span>
                  <span>
                    {item.lastReviewedAt
                      ? format(admin.resources.lastReviewed, { date: formatDate(item.lastReviewedAt) })
                      : admin.resources.neverReviewed}
                  </span>
                </p>
                {item.openRevisions > 0 ? (
                  <p className="inline-flex items-center gap-1 text-base font-bold">
                    <Clock aria-hidden="true" className="size-4" />
                    {admin.resources.pendingChanges}
                  </p>
                ) : null}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <StatusBadge status={item.isActive ? "published" : "inactive"} />
                <ButtonLink href={`/admin/resources/${item.id}`} variant="secondary">
                  {admin.resources.edit}
                  <span className="sr-only">: {item.name}</span>
                </ButtonLink>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
