import type { ReactNode } from "react";
import type { Dictionary, Locale } from "@/lib/i18n";

/** Heading and introduction shared by the blank form and the pre-filled one. */
export function SubmitShell({
  locale,
  dictionary,
  children,
}: {
  locale: Locale;
  dictionary: Dictionary;
  children: ReactNode;
}) {
  const { submit } = dictionary;
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-10">
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-bold md:text-4xl">{submit.heading}</h1>
        <p className="text-xl">{submit.intro}</p>
        {locale !== "es" ? <p className="text-muted-foreground">{submit.formLanguage}</p> : null}
      </div>
      {children}
    </div>
  );
}
