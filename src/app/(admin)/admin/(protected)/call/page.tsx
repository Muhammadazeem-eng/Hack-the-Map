import type { Metadata } from "next";
import admin from "@/i18n/admin.es.json";
import { listResourceOptions } from "@/lib/admin-queries";
import { requireStaff } from "@/lib/auth";
import { CallForm } from "./CallForm";

export const metadata: Metadata = { title: admin.call.heading };

/** For organisations that prefer the phone: staff note what they were told. */
export default async function CallPage() {
  await requireStaff();
  const resources = await listResourceOptions();
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold">{admin.call.heading}</h1>
        <p className="max-w-prose text-muted-foreground">{admin.call.intro}</p>
      </div>
      {resources.length ? <CallForm resources={resources} /> : <p>{admin.call.none}</p>}
    </div>
  );
}
