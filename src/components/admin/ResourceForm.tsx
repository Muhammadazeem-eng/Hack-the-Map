"use client";

import { ArrowLeft, ArrowRight, Check, CircleAlert, Info, Lock, Plus } from "lucide-react";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
  type FormEvent,
  type MouseEvent,
  type ReactNode,
} from "react";
import { I18nField } from "@/components/admin/I18nField";
import { LocationPicker } from "@/components/admin/LocationPicker";
import { ServiceIcon } from "@/components/guide/ServiceIcon";
import { serviceTypeSeeds } from "@/data/service-types";
import { ServiceFieldset, type ServiceTypeOption } from "@/components/admin/ServiceFieldset";
import { Button } from "@/components/ui/Button";
import { Field, SelectField, TextareaField } from "@/components/ui/Field";
import { districts } from "@/data/districts";
import form from "@/i18n/form.es.json";
import { districtName, isDistrictSlug } from "@/data/districts";
import { cn } from "@/lib/cn";
import { format } from "@/lib/format";
import {
  emptyService,
  fieldId,
  issuesToErrors,
  toFormValues,
  toPayload,
  type FieldError,
  type FormResult,
  type FormValues,
} from "@/lib/form-state";
import { hoursSummary } from "@/lib/guide/hours";
import { resourceInputSchema, type ResourceInput } from "@/lib/validation/resource";
import {
  LOOKUP_MIN_LENGTH,
  lookupMatches,
  SERVICE_PICKER_ID,
  stepForField,
  stepsFor,
  toggleServiceType,
  type LookupEntry,
  type WizardStep,
} from "@/lib/wizard";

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
  /**
   * Names of organisations already in the guide. When given, the external form
   * starts by asking which organisation this is, so one that is already listed
   * is sent to its own update link instead of being entered twice.
   */
  lookup?: LookupEntry[];
};

const noSubscription = () => () => {};
const typeIcons = new Map(serviceTypeSeeds.map((type) => [type.slug, type.icon]));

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
export function ResourceForm({ mode, action, serviceTypes, initial, hidden, intents, lookup }: Props) {
  const [values, setValues] = useState<FormValues>(() => toFormValues(initial));
  const [result, formAction, actionPending] = useActionState(action, initialResult);
  const [transitionPending, startTransition] = useTransition();
  const pending = actionPending || transitionPending;
  const summaryRef = useRef<HTMLDivElement>(null);
  const isStaff = mode === "staff";

  // The external form is split into steps. Until the page's script has loaded
  // every step is shown, so the form still works without it.
  const scripted = useSyncExternalStore(noSubscription, () => true, () => false);
  const steps = stepsFor(Boolean(lookup));
  const [stepIndex, setStepIndex] = useState(0);
  const wizard = !isStaff && scripted;
  const step = steps[stepIndex];
  const lastStep = stepIndex === steps.length - 1;
  const stepHeading = useRef<HTMLHeadingElement>(null);
  /** Problems found in the browser before sending. They replace the server's until the next send. */
  const [localErrors, setLocalErrors] = useState<FieldError[] | null>(null);
  const [lookupText, setLookupText] = useState("");
  const [found, setFound] = useState<LookupEntry | null>(null);
  const shows = (name: WizardStep) => !wizard || step === name;

  const goTo = (index: number) => {
    setStepIndex(index);
    // Move focus to the new step's title, so it is announced and the page does not stay scrolled at the bottom.
    requestAnimationFrame(() => stepHeading.current?.focus());
  };

  const check = (): FieldError[] => {
    const parsed = resourceInputSchema.safeParse(toPayload(values, isStaff));
    return parsed.success ? [] : issuesToErrors(parsed.error.issues);
  };

  const next = () => {
    const problems =
      step === "services"
        ? // On this step the only question is which services are offered.
          values.services.some((service) => service.type)
          ? []
          : [{ path: SERVICE_PICKER_ID, message: form.wizard.pickOne }]
        : check().filter((error) => stepForField(error.path) === step);
    if (problems.length) {
      setLocalErrors(problems);
      requestAnimationFrame(() => summaryRef.current?.focus());
      return;
    }
    setLocalErrors(null);
    // A blank entry left beside ticked services would only produce errors on the next step.
    if (step === "services") set("services", values.services.filter((service) => service.type));
    goTo(stepIndex + 1);
  };

  const showField = (event: MouseEvent<HTMLAnchorElement>, path: string) => {
    if (!wizard) return;
    event.preventDefault();
    const target = steps.indexOf(stepForField(path));
    if (target >= 0) setStepIndex(target);
    requestAnimationFrame(() => document.getElementById(path)?.focus());
  };

  const errors = localErrors ?? result.errors ?? [];
  const errorFor = (id: string) => errors.find((error) => error.path === id)?.message;
  const formError = localErrors ? undefined : result.formError;
  const hasProblem = errors.length > 0 || Boolean(formError);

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
    if (wizard) {
      // Pressing Enter in a field must not send a half-filled form.
      if (!lastStep) {
        if (step !== "lookup") next();
        return;
      }
      const problems = check();
      if (problems.length) {
        setLocalErrors(problems);
        setStepIndex(steps.indexOf(stepForField(problems[0].path)));
        requestAnimationFrame(() => summaryRef.current?.focus());
        return;
      }
      setLocalErrors(null);
    }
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
            {formError ?? (localErrors ? form.wizard.fixFirst : form.errors.summary)}
          </h2>
          {errors.length ? (
            <ul className="list-disc pl-6">
              {errors.map((error) => (
                <li key={error.path}>
                  <a href={`#${error.path}`} onClick={(event) => showField(event, error.path)} className="font-bold text-danger underline">
                    {error.message}
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}

      {wizard ? (
        // Keyed by the step: the texts are replaced whole, which a page translated by the browser needs.
        <div key={step} className="flex flex-col gap-2">
          <p className="font-bold">
            {format(form.wizard.step, { n: stepIndex + 1, total: steps.length })} · {form.wizard.steps[step]}
          </p>
          {/* The bars only repeat the sentence above. */}
          <ol aria-hidden="true" className="flex gap-2">
            {steps.map((name, index) => (
              <li key={name} className={cn("h-2 flex-1 rounded-full", index < stepIndex ? "bg-ink" : index === stepIndex ? "bg-primary" : "bg-surface-strong")} />
            ))}
          </ol>
          <h2 ref={stepHeading} tabIndex={-1} className="mt-2 text-3xl font-bold">
            {step === "lookup"
              ? form.wizard.lookupTitle
              : step === "send"
                ? form.wizard.reviewTitle
                : step === "services"
                  ? form.wizard.pickTitle
                  : form.wizard.steps[step]}
          </h2>
        </div>
      ) : null}

      {wizard && lookup && step === "lookup" ? (
        <>
          <p className="text-xl">{form.wizard.lookupIntro}</p>
          <Section title={form.wizard.steps.lookup}>
            <Field
              id="entity-lookup"
              label={form.wizard.lookupLabel}
              hint={form.wizard.lookupHint}
              type="search"
              autoComplete="off"
              maxLength={100}
              value={lookupText}
              onChange={(event) => {
                setLookupText(event.target.value);
                setFound(null);
              }}
            />
            {found ? (
              <div role="status" className="flex flex-col items-start gap-3 rounded-md border-2 border-ink bg-surface p-4">
                <p className="flex items-start gap-2 text-xl font-bold">
                  <Info aria-hidden="true" className="mt-1 size-6 shrink-0" />
                  {format(form.wizard.found, { name: found.name })}
                </p>
                <p>{form.wizard.foundText}</p>
                <Button
                  variant="secondary"
                  onClick={() => {
                    setFound(null);
                    goTo(stepIndex + 1);
                  }}
                >
                  {form.wizard.notMine}
                </Button>
              </div>
            ) : lookupText.trim().length >= LOOKUP_MIN_LENGTH ? (
              lookupMatches(lookup, lookupText).length ? (
                <ul aria-label={form.wizard.lookupResults} className="flex flex-col gap-2">
                  {lookupMatches(lookup, lookupText).map((entry) => (
                    <li key={`${entry.name}-${entry.address}`}>
                      <button
                        type="button"
                        onClick={() => setFound(entry)}
                        className="flex min-h-11 w-full cursor-pointer flex-wrap items-center justify-between gap-x-4 rounded-md border-2 border-ink bg-card px-3 py-2 text-left hover:bg-surface"
                      >
                        <span className="font-bold">{entry.name}</span>
                        <span className="text-muted-foreground">{entry.address}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p role="status">{form.wizard.lookupNone}</p>
              )
            ) : null}
          </Section>
          <Section title={form.wizard.firstTime}>
            <div>
              <Button variant="secondary" onClick={() => goTo(stepIndex + 1)}>
                {form.wizard.register}
              </Button>
            </div>
          </Section>
        </>
      ) : null}

      <div hidden={!shows("entity")} className="flex flex-col gap-6">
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

      </div>

      {wizard && step === "services" ? (
        <fieldset id={SERVICE_PICKER_ID} tabIndex={-1} className="flex flex-col gap-3">
          <legend className="sr-only">{form.wizard.pickLegend}</legend>
          <p className="text-xl">{form.wizard.pickIntro}</p>
          {serviceTypes.map((type) => {
            const ticked = values.services.some((service) => service.type === type.slug);
            return (
              <label
                key={type.slug}
                className={cn(
                  "flex min-h-14 cursor-pointer items-center gap-4 rounded-md border-2 bg-card px-4 py-2 text-lg font-bold has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ring",
                  // The tick, not the border, says it is chosen.
                  ticked ? "border-ink bg-surface" : "border-border-soft hover:border-ink",
                )}
              >
                <input
                  type="checkbox"
                  checked={ticked}
                  onChange={() => set("services", toggleServiceType(values.services, type.slug, emptyService))}
                  className="peer sr-only"
                />
                <span
                  aria-hidden="true"
                  className={cn("flex size-7 shrink-0 items-center justify-center rounded border-2 border-ink", ticked ? "bg-ink text-on-ink" : "bg-card")}
                >
                  {ticked ? <Check className="size-5" /> : null}
                </span>
                <ServiceIcon name={typeIcons.get(type.slug) ?? ""} className={cn("size-6 shrink-0", ticked && "text-primary")} />
                {type.name}
              </label>
            );
          })}
        </fieldset>
      ) : null}

      <div hidden={!shows("details")} className="flex flex-col gap-4">
        <h2 id={fieldId(["services"])} tabIndex={-1} className={cn("text-2xl font-bold", wizard && "sr-only")}>
          {form.sections.services}
        </h2>
        {wizard ? <p className="text-xl">{form.wizard.detailsIntro}</p> : null}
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
        <div hidden={!shows("send")} className="flex flex-col gap-6">
        {/* Built when the step opens, so it always shows the current values, also on a translated page. */}
        {wizard && step === "send" ? (
          <Section title={form.wizard.reviewEntity}>
            <p>{form.wizard.reviewIntro}</p>
            <dl className="flex flex-col gap-1">
              <dt className="sr-only">{form.fields.name}</dt>
              <dd className="text-xl font-bold">{values.name}</dd>
              <dt className="sr-only">{form.fields.address}</dt>
              <dd>
                {values.address}
                {isDistrictSlug(values.district) ? ` · ${districtName(values.district)}` : ""}
              </dd>
              {values.phone ? (
                <>
                  <dt className="sr-only">{form.fields.phone}</dt>
                  <dd className="tabular-nums">{values.phone}</dd>
                </>
              ) : null}
            </dl>
            <div>
              <Button variant="secondary" onClick={() => goTo(steps.indexOf("entity"))}>
                {form.wizard.change}
                <span className="sr-only">: {form.wizard.steps.entity}</span>
              </Button>
            </div>
            <h3 className="text-xl font-bold">{form.wizard.reviewServices}</h3>
            <ul className="flex flex-col gap-2">
              {values.services.map((service) => (
                <li key={service.key} className="rounded-md border-2 border-ink p-3">
                  <p className="font-bold">{serviceTypes.find((type) => type.slug === service.type)?.name ?? form.wizard.noService}</p>
                  <p className="tabular-nums">{hoursSummary(service.hours, form.wizard.days) || form.wizard.noHours}</p>
                </li>
              ))}
            </ul>
            <div>
              <Button variant="secondary" onClick={() => goTo(steps.indexOf("details"))}>
                {form.wizard.change}
                <span className="sr-only">: {form.wizard.steps.services}</span>
              </Button>
            </div>
          </Section>
        ) : null}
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
        </div>
      )}

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap gap-3 border-t border-border-soft bg-background px-4 py-3">
        {wizard && stepIndex > 0 ? (
          <Button variant="secondary" onClick={() => goTo(stepIndex - 1)} disabled={pending}>
            <ArrowLeft aria-hidden="true" className="size-5" />
            {form.wizard.back}
          </Button>
        ) : null}
        {wizard && !lastStep && step !== "lookup" ? (
          <Button onClick={next} className="ml-auto">
            {form.wizard.next}
            <ArrowRight aria-hidden="true" className="size-5" />
          </Button>
        ) : null}
        {!wizard || lastStep
          ? intents.map(({ intent, label, variant }) => (
              <Button
                key={intent}
                type="submit"
                name="intent"
                value={intent}
                variant={variant ?? "secondary"}
                disabled={pending}
                className={wizard ? "ml-auto" : undefined}
              >
                <span key={pending ? "saving" : "label"}>{pending ? form.actions.saving : label}</span>
              </Button>
            ))
          : null}
      </div>
    </form>
  );
}
