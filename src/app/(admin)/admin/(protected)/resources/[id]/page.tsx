import { ArrowLeft, ExternalLink, Eye, EyeOff, RefreshCw } from "lucide-react";
import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { CopyField } from "@/components/admin/CopyField";
import { ResourceForm } from "@/components/admin/ResourceForm";
import { SavedNotice } from "@/components/admin/SavedNotice";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import admin from "@/i18n/admin.es.json";
import form from "@/i18n/form.es.json";
import { getAdminResource, listServiceTypeOptions } from "@/lib/admin-queries";
import { requireStaff } from "@/lib/auth";
import { regenerateLinkAction, saveResourceAction, setResourceActiveAction, setServiceActiveAction } from "../actions";

export const metadata: Metadata = { title: admin.resources.heading };

const intents = [
  { intent: "draft", label: form.actions.saveDraft },
  { intent: "pending", label: form.actions.sendToReview },
  { intent: "publish", label: form.actions.publish, variant: "primary" as const },
];

const backLink = "inline-flex min-h-11 items-center gap-2 font-bold text-primary underline";

export default async function ResourcePage({ params, searchParams }: PageProps<"/admin/resources/[id]">) {
  await requireStaff();
  const { id } = await params;
  const { saved } = await searchParams;
  const serviceTypes = await listServiceTypeOptions();

  if (id === "new") {
    return (
      <div className="flex flex-col gap-6">
        <Link href="/admin/resources" className={backLink}>
          <ArrowLeft aria-hidden="true" className="size-5" />
          {admin.edit.back}
        </Link>
        <h1 className="text-3xl font-bold">{admin.edit.newHeading}</h1>
        <ResourceForm mode="staff" action={saveResourceAction} serviceTypes={serviceTypes} intents={intents} />
      </div>
    );
  }

  if (!z.uuid().safeParse(id).success) notFound();
  const data = await getAdminResource(id);
  if (!data) notFound();
  const { resource, input, services } = data;

  // Built from the address the staff member is using, so the link is right on
  // any domain without extra configuration.
  const requestHeaders = await headers();
  const host = requestHeaders.get("x-forwarded-host") ?? requestHeaders.get("host") ?? "localhost:3000";
  const protocol = requestHeaders.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  // SITE_URL, when set, wins: it cannot be influenced by request headers.
  const origin = process.env.SITE_URL?.replace(/\/$/, "") || `${protocol}://${host}`;
  const updateLink = `${origin}/es/submit/${resource.editToken}`;

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/resources" className={backLink}>
        <ArrowLeft aria-hidden="true" className="size-5" />
        {admin.edit.back}
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold">{resource.name}</h1>
        <StatusBadge status={resource.isActive ? "published" : "inactive"} />
      </div>
      <SavedNotice saved={saved} />

      <section className="flex flex-col gap-4 rounded-2xl border border-border-soft bg-card p-4 shadow-card md:p-6">
        <h2 className="text-2xl font-bold">{admin.edit.visibility}</h2>
        <p className="text-muted-foreground">{admin.edit.visibilityHint}</p>
        <div className="flex flex-wrap items-center gap-3">
          <form action={setResourceActiveAction}>
            <input type="hidden" name="resourceId" value={resource.id} />
            <input type="hidden" name="active" value={String(!resource.isActive)} />
            <Button type="submit" variant={resource.isActive ? "danger" : "primary"}>
              {resource.isActive ? (
                <EyeOff aria-hidden="true" className="size-5" />
              ) : (
                <Eye aria-hidden="true" className="size-5" />
              )}
              {resource.isActive ? admin.edit.deactivateResource : admin.edit.activateResource}
            </Button>
          </form>
          {resource.isActive ? (
            // The public guide has its own root layout, so this needs a full page load.
            <a href={`/es/resource/${resource.slug}`} className={backLink}>
              <ExternalLink aria-hidden="true" className="size-5" />
              {admin.edit.viewPublic}
            </a>
          ) : null}
        </div>

        <h3 className="text-xl font-bold">{admin.edit.servicesVisibility}</h3>
        <ul className="flex flex-col gap-2">
          {services.map((service) => (
            <li key={service.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-border-soft pt-2">
              <span className="font-bold">{service.name}</span>
              <span className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-1 text-base">
                  {service.isActive ? (
                    <Eye aria-hidden="true" className="size-4" />
                  ) : (
                    <EyeOff aria-hidden="true" className="size-4" />
                  )}
                  {service.isActive ? admin.edit.active : admin.edit.inactive}
                </span>
                <form action={setServiceActiveAction}>
                  <input type="hidden" name="resourceId" value={resource.id} />
                  <input type="hidden" name="serviceId" value={service.id} />
                  <input type="hidden" name="active" value={String(!service.isActive)} />
                  <Button type="submit" variant="secondary">
                    {service.isActive ? admin.edit.deactivate : admin.edit.activate}
                    <span className="sr-only">: {service.name}</span>
                  </Button>
                </form>
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3 rounded-2xl border border-border-soft bg-card p-4 shadow-card md:p-6">
        <p className="text-muted-foreground">{admin.edit.updateLinkHint}</p>
        <CopyField id="update-link" label={admin.edit.updateLink} value={updateLink} />
        <p className="text-base text-muted-foreground">{admin.edit.regenerateHint}</p>
        <form action={regenerateLinkAction}>
          <input type="hidden" name="resourceId" value={resource.id} />
          <Button type="submit" variant="secondary">
            <RefreshCw aria-hidden="true" className="size-5" />
            {admin.edit.regenerateLink}
          </Button>
        </form>
      </section>

      <div className="flex flex-col gap-2">
        <h2 className="text-2xl font-bold">{admin.edit.editHeading}</h2>
        <p className="max-w-prose text-muted-foreground">{admin.edit.editIntro}</p>
      </div>
      <ResourceForm
        mode="staff"
        action={saveResourceAction}
        serviceTypes={serviceTypes}
        initial={input}
        hidden={{ resourceId: resource.id }}
        intents={intents}
      />
    </div>
  );
}
