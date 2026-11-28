"use client";

import { CircleAlert, Lock, Plus } from "lucide-react";
import { useActionState, useEffect, useRef, useState, useTransition, type FormEvent, type ReactNode } from "react";
import { I18nField } from "@/components/admin/I18nField";
import { LocationPicker } from "@/components/admin/LocationPicker";
import { ServiceFieldset, type ServiceTypeOption } from "@/components/admin/ServiceFieldset";
import { Button } from "@/components/ui/Button";
import { Field, SelectField, TextareaField } from "@/components/ui/Field";
import { districts } from "@/data/districts";
import form from "@/i18n/form.es.json";
import {
  emptyService,
  fieldId,
  toFormValues,
  toPayload,
  type FormResult,
  type FormValues,
} from "@/lib/form-state";
import type { ResourceInput } from "@/lib/validation/resource";

type Props = {
  /** "staff" shows everything. "external" hides internal fields, translations and the map. */
  mode: "staff" | "external";
  action: (previous: FormResult, formData: FormData) => Promise<FormResult>;
  serviceTypes: ServiceTypeOption[];
  initial?: ResourceInput;
  /** Extra values sent with the form, such as the resource or revision being edited. */
  hidden?: Record<string, string>;
  /** Which buttons to show. Each one submits the form with its own intent. */
  intents: Array<{ intent: string; label: string; variant?: "primary" | "secondary" }>;
};

function Section({ title, children, tone }: { title: string; children: ReactNode; tone?: "internal" }) {
  return (
    <section
      className={
        tone === "internal"
          ? "flex flex-col gap-5 rounded-2xl border-2 border-dashed border-border bg-surface p-4 md:p-6"
          : "flex flex-col gap-5 rounded-2xl border border-border-soft bg-card p-4 shadow-card md:p-6"
      }
    >
      <h2 className="flex items-center gap-2 text-2xl font-bold">
        {tone === "internal" ? <Lock aria-hidden="true" className="size-6 shrink-0" /> : null}
        {title}
      </h2>
      {children}
    </section>
  );
}

const initialResult: FormResult = {};

/**
 * The one form for a resource and its services. The back office and the form for
 * outside organisations both use it, so the data is always collected the same way.
 */
export function ResourceForm({ mode, action, serviceTypes, initial, hidden, intents }: Props) {
  const [values, setValues] = useState<FormValues>(() => toFormValues(initial));
  const [result, formAction, actionPending] = useActionState(action, initialResult);
  const [transitionPending, startTransition] = useTransition();
  const pending = actionPending || transitionPending;
  const summaryRef = useRef<HTMLDivElement>(null);
  const isStaff = mode === "staff";

  const errors = result.errors ?? [];
  const errorFor = (id: string) => errors.find((error) => error.path === id)?.message;
  const hasProblem = errors.length > 0 || Boolean(result.formError);

  // After a failed save, move focus to the summary so it is noticed and announced.
  useEffect(() => {
    if (result.errors?.length || result.formError) summaryRef.current?.focus();
  }, [result]);

  const set = <K extends keyof FormValues>(key: K, value: FormValues[K]) =>
    setValues((current) => ({ ...current, [key]: value }));

  const textProps = (key: "name" | "address" | "postalCode" | "phone" | "email" | "website") => ({
    id: fieldId([key]),
    error: errorFor(fieldId([key])),
    value: values[key],
    onChange: (event: { target: { value: string } }) => set(key, event.target.value),
  });

  // React clears a form after its action runs, which emptied the drop-downs and
  // the "your details" fields whenever validation failed. Sending the data by
  // hand keeps everything the person typed. Without JavaScript the plain form
  // action below still works.
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const submitter = (event.nativeEvent as SubmitEvent).submitter;
    const data = new FormData(event.currentTarget, submitter);
    startTransition(() => formAction(data));
  };

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
      <input type="hidden" name="payload" value={JSON.stringify(toPayload(values, isStaff))} />
      {Object.entries(hidden ?? {}).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}

      {hasProblem ? (
        <div
          ref={summaryRef}
          role="alert"
          tabIndex={-1}
          className="flex flex-col gap-2 rounded-2xl border-2 border-danger bg-card p-4"
        >
          <h2 className="flex items-center gap-2 text-xl font-bold text-danger">
            <CircleAlert aria-hidden="true" className="size-6 shrink-0" />
            {result.formError ?? form.errors.summary}
          </h2>
          {errors.length ? (
            <ul className="list-disc pl-6">
              {errors.map((error) => (
                <li key={error.path}>
                  <a href={`#${error.path}`} className="font-bold text-danger underline">
                    {error.message}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      <Section title={form.sections.resource}>
        <Field label={form.fields.name} required maxLength={200} {...textProps("name")} />
        <Field label={form.fields.address} required maxLength={200} autoComplete="off" {...textProps("address")} />
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={form.fields.postalCode} maxLength={10} inputMode="numeric" {...textProps("postalCode")} />
          <SelectField
            id={fieldId(["district"])}
            label={form.fields.district}
            required
            error={errorFor(fieldId(["district"]))}
            value={values.district}
            onChange={(event) => set("district", event.target.value)}
          >
            <option value="">{form.fields.districtPlaceholder}</option>
            {districts.map((district) => (
              <option key={district.slug} value={district.slug}>
                {district.name}
              </option>
            ))}
          </SelectField>
        </div>
        <I18nField
          id={fieldId(["howToGetThere"])}
          label={form.fields.howToGetThere}
          hint={form.fields.howToGetThereHint}
          value={values.howToGetThere}
          onChange={(value) => set("howToGetThere", value)}
          showTranslations={isStaff}
        />
      </Section>

      {isStaff ? (
        <Section title={form.sections.location}>
          <LocationPicker
            lat={values.lat}
            lng={values.lng}
            onChange={(lat, lng) => setValues((current) => ({ ...current, lat, lng }))}
            errorFor={errorFor}
          />
        </Section>
      ) : null}

      <Section title={form.sections.contact}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={form.fields.phone} type="tel" maxLength={40} {...textProps("phone")} />
          <Field label={form.fields.email} type="email" maxLength={200} {...textProps("email")} />
        </div>
        <Field label={form.fields.website} hint={form.fields.websiteHint} type="url" maxLength={200} {...textProps("website")} />
        <I18nField
          id={fieldId(["notes"])}
          label={form.fields.notes}
          hint={form.fields.notesHint}
          value={values.notes}
          onChange={(value) => set("notes", value)}
          showTranslations={isStaff}
          multiline
        />
      </Section>

      <div className="flex flex-col gap-4">
        <h2 id={fieldId(["services"])} className="text-2xl font-bold">
          {form.sections.services}
        </h2>
        {values.services.map((service, index) => (
          <ServiceFieldset
            key={service.key}
            index={index}
            service={service}
            serviceTypes={serviceTypes}
            canRemove={values.services.length > 1}
            showTranslations={isStaff}
            errorFor={errorFor}
            onChange={(next) =>
              set(
                "services",
                values.services.map((item) => (item.key === service.key ? next : item)),
              )
            }
            onRemove={() =>
              set(
                "services",
                values.services.filter((item) => item.key !== service.key),
              )
            }
          />
        ))}
        <div>
          <Button variant="secondary" onClick={() => set("services", [...values.services, emptyService()])}>
            <Plus aria-hidden="true" className="size-5" />
            {form.actions.addService}
          </Button>
        </div>
      </div>

      {isStaff ? (
        <Section title={form.sections.internal} tone="internal">
          <p>{form.fields.internalHint}</p>
          <TextareaField
            id={fieldId(["internalNotes"])}
            label={form.fields.internalNotes}
            hint={form.fields.internalNotesHint}
            maxLength={2000}
            value={values.internalNotes}
            onChange={(event) => set("internalNotes", event.target.value)}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              id={fieldId(["contactPerson"])}
              label={form.fields.contactPerson}
              maxLength={200}
              value={values.contactPerson}
              onChange={(event) => set("contactPerson", event.target.value)}
            />
            <Field
              id={fieldId(["contactEmail"])}
              label={form.fields.contactEmail}
              type="email"
              maxLength={200}
              error={errorFor(fieldId(["contactEmail"]))}
              value={values.contactEmail}
              onChange={(event) => set("contactEmail", event.target.value)}
            />
          </div>
        </Section>
      ) : (
        <Section title={form.sections.submitter}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field id="submitterName" name="submitterName" label={form.fields.submitterName} maxLength={200} autoComplete="name" />
            <Field
              id="submitterEmail"
              name="submitterEmail"
              label={form.fields.submitterEmail}
              type="email"
              maxLength={200}
              autoComplete="email"
            />
          </div>
          <TextareaField
            id="submitterNote"
            name="submitterNote"
            label={form.fields.submitterNote}
            hint={form.fields.submitterNoteHint}
            maxLength={2000}
          />
          {/* Honeypot: people never see or fill this; simple bots do. */}
          <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
            <label htmlFor="company_url">{form.fields.honeypot}</label>
            <input id="company_url" name="company_url" type="text" tabIndex={-1} autoComplete="off" />
          </div>
        </Section>
      )}

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap gap-3 border-t border-border-soft bg-background px-4 py-3">
        {intents.map(({ intent, label, variant }) => (
          <Button key={intent} type="submit" name="intent" value={intent} variant={variant ?? "secondary"} disabled={pending}>
            <span key={pending ? "saving" : "label"}>{pending ? form.actions.saving : label}</span>
          </Button>
        ))}
      </div>
    </form>
  );
}
