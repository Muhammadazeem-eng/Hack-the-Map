import { Info } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { Suspense } from "react";
import { ResourceForm } from "@/components/admin/ResourceForm";
import { getDictionary, isLocale } from "@/lib/i18n";
import { getEditableResourceByToken } from "@/lib/revisions";
import { submitExternalAction } from "../actions";
import { externalIntents, externalServiceTypes } from "../form-options";
import { SubmitShell } from "../SubmitShell";

// This page is shared by link only. It must not appear in search results.
export const metadata: Metadata = { robots: { index: false, follow: false } };

type Params = Promise<{ locale: string; token: string }>;

async function PrefilledForm({ params }: { params: Params }) {
  // Always render at request time: the link is secret and its data must be current.
  await connection();
  const { locale, token } = await params;
  if (!isLocale(locale)) notFound();
  const dictionary = await getDictionary(locale);
  const { submit } = dictionary;

  // Shows only what is already public for this one resource. No internal field is loaded.
  const target = await getEditableResourceByToken(token);

  return (
    <SubmitShell locale={locale} dictionary={dictionary}>
      {target ? (
        <>
          <p className="flex items-start gap-3 rounded-2xl border border-cardboard bg-surface p-4">
            <Info aria-hidden="true" className="mt-0.5 size-6 shrink-0 text-primary" />
            <span>{submit.prefilled}</span>
          </p>
          <ResourceForm
            mode="external"
            action={submitExternalAction}
            serviceTypes={externalServiceTypes}
            initial={target.input}
            hidden={{ locale, token }}
            intents={externalIntents}
          />
        </>
      ) : (
        <p role="alert" className="rounded-2xl border-2 border-danger bg-card p-4 font-bold text-danger">
          {submit.notFound}
        </p>
      )}
    </SubmitShell>
  );
}

/** Form pre-filled with one resource's published data, opened from its secret link. */
export default function SubmitWithTokenPage({ params }: { params: Params }) {
  // The link is only known at request time, so the whole page streams in.
  return (
    <Suspense fallback={<div className="mx-auto h-96 max-w-3xl px-4 py-10" />}>
      <PrefilledForm params={params} />
    </Suspense>
  );
}
