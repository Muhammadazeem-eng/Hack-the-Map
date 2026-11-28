"use client";

import { Send, ShieldCheck, X } from "lucide-react";
import { useActionState, useId, useRef } from "react";
import { reportProblemAction, type ReportResult } from "@/app/(public)/[locale]/resource/[slug]/actions";
import { Button } from "@/components/ui/Button";

export type ReportLabels = {
  open: string;
  title: string;
  intro: string;
  kinds: { value: string; label: string }[];
  message: string;
  messageHint: string;
  anonymous: string;
  send: string;
  sending: string;
  close: string;
  thanks: string;
};

type Props = { locale: string; slug: string; resourceName: string; labels: ReportLabels; maxLength: number };

const initial: ReportResult = { status: "idle" };

/** "Something is wrong? Tell us": a short, anonymous notice to Arrels about this resource. */
export function ReportProblem({ locale, slug, resourceName, labels, maxLength }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [result, action, pending] = useActionState(reportProblemAction, initial);
  const id = useId();

  return (
    <>
      <button
        type="button"
        onClick={() => dialog.current?.showModal()}
        className="inline-flex min-h-11 cursor-pointer items-center self-start font-bold text-primary underline"
      >
        {labels.open}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby={`${id}-title`}
        className="m-auto w-[min(34rem,calc(100vw-2rem))] rounded-xl border-2 border-ink bg-background p-5 text-foreground shadow-card backdrop:bg-ink/60"
      >
        <div className="flex items-start justify-between gap-4">
          <p className="text-base font-bold uppercase tracking-wide text-muted-foreground">{resourceName}</p>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            aria-label={labels.close}
            className="-mr-2 -mt-2 inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-md hover:bg-surface"
          >
            <X aria-hidden="true" className="size-6" />
          </button>
        </div>
        <h2 id={`${id}-title`} className="text-2xl font-bold">
          {labels.title}
        </h2>

        {result.status === "sent" ? (
          <div className="mt-3 flex flex-col items-start gap-4">
            <p role="status" className="text-lg font-bold">
              {labels.thanks}
            </p>
            <Button variant="secondary" onClick={() => dialog.current?.close()}>
              {labels.close}
            </Button>
          </div>
        ) : (
          <form action={action} className="mt-2 flex flex-col gap-4">
            <p className="text-muted-foreground">{labels.intro}</p>
            <input type="hidden" name="locale" value={locale} />
            <input type="hidden" name="slug" value={slug} />
            {/* A trap for scripts that fill every field. People never see it. */}
            <div aria-hidden="true" className="hidden">
              <label>
                Company URL
                <input type="text" name="company_url" tabIndex={-1} autoComplete="off" />
              </label>
            </div>

            <fieldset aria-describedby={result.status === "error" ? `${id}-error` : undefined}>
              <legend className="sr-only">{labels.title}</legend>
              <div className="flex flex-wrap gap-2">
                {labels.kinds.map((kind) => (
                  <label
                    key={kind.value}
                    className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border-2 border-ink bg-card px-4 font-bold has-checked:bg-ink has-checked:text-on-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
                  >
                    <input type="radio" name="kind" value={kind.value} required className="size-5 accent-current" />
                    {kind.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-col gap-1">
              <label htmlFor={`${id}-message`} className="font-bold">
                {labels.message}
              </label>
              <textarea
                id={`${id}-message`}
                name="message"
                rows={3}
                maxLength={maxLength}
                aria-describedby={`${id}-hint`}
                className="rounded-md border-2 border-ink bg-card p-3 text-base"
              />
              <p id={`${id}-hint`} className="text-base text-muted-foreground">
                {labels.messageHint}
              </p>
            </div>

            {result.status === "error" ? (
              <p id={`${id}-error`} role="alert" className="font-bold text-danger">
                {result.message}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-2 text-base text-muted-foreground">
                <ShieldCheck aria-hidden="true" className="size-5 shrink-0" />
                {labels.anonymous}
              </p>
              <Button type="submit" disabled={pending}>
                <Send aria-hidden="true" className="size-5" />
                {pending ? labels.sending : labels.send}
              </Button>
            </div>
          </form>
        )}
      </dialog>
    </>
  );
}
