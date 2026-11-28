"use client";

import { useState } from "react";
import { Field, TextareaField } from "@/components/ui/Field";
import form from "@/i18n/form.es.json";
import type { I18nValue } from "@/lib/form-state";

type Props = {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  value: I18nValue;
  onChange: (value: I18nValue) => void;
  multiline?: boolean;
  /** Outside organisations write in one language; Arrels adds translations. */
  showTranslations: boolean;
};

/** Spanish text with optional Catalan and English translations tucked away. */
export function I18nField({ id, label, hint, error, value, onChange, multiline, showTranslations }: Props) {
  const Control = multiline ? TextareaField : Field;
  // Decided once: open if there is already a translation. Recomputing it on every
  // keystroke closed the panel as soon as the last translation was cleared.
  const [openAtStart] = useState(() => value.ca.trim() !== "" || value.en.trim() !== "");

  return (
    <div className="flex flex-col gap-2">
      <Control
        id={id}
        label={label}
        hint={hint}
        error={error}
        value={value.es}
        maxLength={2000}
        onChange={(event) => onChange({ ...value, es: event.target.value })}
      />
      {showTranslations ? (
        <details className="rounded-xl border border-border-soft bg-background px-3 py-2" open={openAtStart}>
          <summary className="min-h-11 cursor-pointer content-center text-base font-bold text-primary">
            {form.fields.translations}
          </summary>
          <div className="flex flex-col gap-3 pb-2 pt-1">
            <Control
              id={`${id}-ca`}
              label={form.fields.catalan}
              lang="ca"
              value={value.ca}
              maxLength={2000}
              onChange={(event) => onChange({ ...value, ca: event.target.value })}
            />
            <Control
              id={`${id}-en`}
              label={form.fields.english}
              lang="en"
              value={value.en}
              maxLength={2000}
              onChange={(event) => onChange({ ...value, en: event.target.value })}
            />
          </div>
        </details>
      ) : null}
    </div>
  );
}
