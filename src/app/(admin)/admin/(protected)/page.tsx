import { Building2, FilePlus2, PencilLine } from "lucide-react";
import type { Metadata } from "next";
import { SavedNotice } from "@/components/admin/SavedNotice";
import { ButtonLink } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { districtName } from "@/data/districts";
import admin from "@/i18n/admin.es.json";
import { listOpenRevisions } from "@/lib/admin-queries";
import { requireStaff } from "@/lib/auth";
import { formatDate } from "@/lib/dates";
import { format } from "@/lib/format";

export const metadata: Metadata = { title: admin.queue.heading };

type Revision = Awaited<ReturnType<typeof listOpenRevisions>>[number];

function RevisionList({ items, action, empty }: { items: Revision[]; action: string; empty: string }) {
  if (items.length === 0) return <p className="text-muted-foreground">{empty}</p>;
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li
          key={item.id}
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border-soft bg-card p-4 shadow-card"
        >
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-xl font-bold">{item.name}</p>
            <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-base text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-bold text-foreground">
                {item.resourceId ? (
                  <PencilLine aria-hidden="true" className="size-4" />
                ) : (
                  <FilePlus2 aria-hidden="true" className="size-4" />
                )}
                {item.resourceId ? admin.queue.changeTo : admin.queue.newResource}
              </span>
              <span className="inline-flex items-center gap-1">
                <Building2 aria-hidden="true" className="size-4" />
                {item.source === "external" ? admin.queue.sourceExternal : item.source === "call" ? admin.queue.sourceCall : admin.queue.sourceStaff}
              </span>
              <span>{districtName(item.district)}</span>
              <span>{format(admin.queue.received, { date: formatDate(item.createdAt) })}</span>
              {item.submitterName ? <span>{format(admin.queue.sentBy, { name: item.submitterName })}</span> : null}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={item.status} />
            <ButtonLink href={`/admin/revisions/${item.id}`}>{action}</ButtonLink>
          </div>
        </li>
      ))}
    </ul>
  );
}

export default async function QueuePage({ searchParams }: PageProps<"/admin">) {
  await requireStaff();
  const { saved } = await searchParams;
  const open = await listOpenRevisions();
  const pending = open.filter((item) => item.status === "pending");
  const drafts = open.filter((item) => item.status === "draft");

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex max-w-prose flex-col gap-2">
          <h1 className="text-3xl font-bold">{admin.queue.heading}</h1>
          <p className="text-muted-foreground">{admin.queue.intro}</p>
        </div>
        <ButtonLink href="/admin/resources/new" variant="secondary">
          {admin.resources.new}
        </ButtonLink>
      </div>
      <SavedNotice saved={saved} />
      <section aria-labelledby="pending-heading" className="flex flex-col gap-3">
        <h2 id="pending-heading" className="text-2xl font-bold">
          {admin.queue.pending} ({pending.length})
        </h2>
        <RevisionList items={pending} action={admin.queue.review} empty={admin.queue.empty} />
      </section>
      <section aria-labelledby="drafts-heading" className="flex flex-col gap-3">
        <h2 id="drafts-heading" className="text-2xl font-bold">
          {admin.queue.drafts} ({drafts.length})
        </h2>
        <RevisionList items={drafts} action={admin.queue.continue} empty={admin.queue.noDrafts} />
      </section>
    </div>
  );
}
