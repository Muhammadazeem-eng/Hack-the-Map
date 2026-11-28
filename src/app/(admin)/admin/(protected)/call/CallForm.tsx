"use client";

import { Save } from "lucide-react";
import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import admin from "@/i18n/admin.es.json";
import { registerCallAction, type CallResult } from "./actions";

const initial: CallResult = {};
const field = "min-h-11 w-full rounded-md border-2 border-ink bg-card px-3 text-base";

export function CallForm({ resources }: { resources: Array<{ id: string; name: string }> }) {
  const [result, action, pending] = useActionState(registerCallAction, initial);
  const text = admin.call;

  return (
    <form action={action} className="flex max-w-xl flex-col gap-5 rounded-lg border-2 border-ink bg-card p-4 md:p-6">
      <div className="flex flex-col gap-1">
        <label htmlFor="call-resource" className="font-bold">
          {text.resource}
        </label>
        <select id="call-resource" name="resourceId" required defaultValue="" className={field}>
          <option value="" disabled>
            {text.choose}
          </option>
          {resources.map((resource) => (
            <option key={resource.id} value={resource.id}>
              {resource.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="call-contact" className="font-bold">
          {text.contact}
        </label>
        <input id="call-contact" name="contact" type="text" maxLength={200} autoComplete="off" aria-describedby="call-contact-hint" className={field} />
        <p id="call-contact-hint" className="text-base text-muted-foreground">
          {text.contactHint}
        </p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="font-bold">{text.changed}</legend>
        <div className="flex flex-wrap gap-2">
          {[
            { value: "same", label: text.same },
            { value: "changes", label: text.changes },
          ].map((option) => (
            <label
              key={option.value}
              className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-md border-2 border-ink bg-card px-4 font-bold has-checked:bg-ink has-checked:text-on-ink has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring"
            >
              <input type="radio" name="outcome" value={option.value} required className="size-5 accent-current" />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      {result.error ? (
        <p role="alert" className="font-bold text-danger">
          {result.error}
        </p>
      ) : null}

      <p className="text-base text-muted-foreground">{admin.roles.reviewNote}</p>
      <Button type="submit" disabled={pending} className="self-start">
        <Save aria-hidden="true" className="size-5" />
        {text.save}
      </Button>
    </form>
  );
}
