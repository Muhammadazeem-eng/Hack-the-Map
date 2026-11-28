import { CircleCheck } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, isLocale } from "@/lib/i18n";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ThanksPage({ params }: PageProps<"/[locale]/submit/thanks">) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { submit } = await getDictionary(locale);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-4 px-4 py-16">
      <CircleCheck aria-hidden="true" className="size-14 text-success" />
      <h1 className="text-3xl font-bold md:text-4xl">{submit.thanksHeading}</h1>
      <p className="text-xl">{submit.thanksText}</p>
    </div>
  );
}
