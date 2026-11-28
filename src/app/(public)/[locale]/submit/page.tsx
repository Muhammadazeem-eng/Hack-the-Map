import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ResourceForm } from "@/components/admin/ResourceForm";
import { getGuide } from "@/lib/guide/queries";
import { getDictionary, isLocale } from "@/lib/i18n";
import { submitExternalAction } from "./actions";
import { externalIntents, externalServiceTypes } from "./form-options";
import { SubmitShell } from "./SubmitShell";

// This page is shared by link only. It must not appear in search results.
export const metadata: Metadata = { robots: { index: false, follow: false } };

/** Blank form for an organisation that is not in the guide yet. */
export default async function SubmitPage({ params }: PageProps<"/[locale]/submit">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dictionary = await getDictionary(locale);
  // Names and addresses already shown in the public guide: nothing internal.
  const guide = await getGuide({ types: [], districts: [] });
  const lookup = [...guide.socialServices, ...guide.matches].map(({ name, address }) => ({ name, address }));

  return (
    <SubmitShell locale={locale} dictionary={dictionary}>
      <ResourceForm
        mode="external"
        action={submitExternalAction}
        serviceTypes={externalServiceTypes}
        hidden={{ locale }}
        intents={externalIntents}
        lookup={lookup}
      />
    </SubmitShell>
  );
}
