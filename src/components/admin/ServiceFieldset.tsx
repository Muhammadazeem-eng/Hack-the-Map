"use client";

import { Trash2 } from "lucide-react";
import { HoursEditor } from "@/components/admin/HoursEditor";
import { I18nField } from "@/components/admin/I18nField";
import { Button } from "@/components/ui/Button";
import { SelectField } from "@/components/ui/Field";
import form from "@/i18n/form.es.json";
import { fieldId, type FormService } from "@/lib/form-state";
import { format } from "@/lib/format";
import { petsPolicies, womenSpecificValues, type PetsPolicy, type WomenSpecific } from "@/lib/types";

export type ServiceTypeOption = { slug: string; name: string };

type Props = {
  index: number;
  service: FormService;
  serviceTypes: ServiceTypeOption[];
  canRemove: boolean;
  showTranslations: boolean;
  onChange: (service: FormService) => void;
  onRemove: () => void;
  errorFor: (id: string) => string | undefined;
};

/** One service of a resource: its type, hours and access conditions. */
export function ServiceFieldset({
  index,
  service,
  serviceTypes,
  canRemove,
  showTranslations,
  onChange,
  onRemove,
  errorFor,
}: Props) {
  const id = (name: string) => fieldId(["services", index, name]);
  const set = <K extends keyof FormService>(key: K, value: FormService[K]) => onChange({ ...service, [key]: value });
  const title = format(form.service, { n: index + 1 });

  return (
    <fieldset className="flex flex-col gap-5 rounded-2xl border border-border-soft bg-card p-4 shadow-card md:p-6">
      <legend className="float-left mb-2 w-full text-xl font-bold">{title}</legend>

      <SelectField
        id={id("type")}
        label={form.fields.serviceType}
        required
        error={errorFor(id("type"))}
        value={service.type}
        onChange={(event) => set("type", event.target.value)}
      >
        <option value="">{form.fields.serviceTypePlaceholder}</option>
        {serviceTypes.map((type) => (
          <option key={type.slug} value={type.slug}>
            {type.name}
          </option>
        ))}
      </SelectField>

      <I18nField
        id={id("description")}
        label={form.fields.description}
        value={service.description}
        onChange={(value) => set("description", value)}
        showTranslations={showTranslations}
        multiline
      />

      <HoursEditor serviceIndex={index} hours={service.hours} onChange={(hours) => set("hours", hours)} errorFor={errorFor} />

      <I18nField
        id={id("hoursNote")}
        label={form.fields.hoursNote}
        hint={form.fields.hoursNoteHint}
        value={service.hoursNote}
        onChange={(value) => set("hoursNote", value)}
        showTranslations={showTranslations}
      />

      <I18nField
        id={id("accessConditions")}
        label={form.fields.accessConditions}
        hint={form.fields.accessConditionsHint}
        value={service.accessConditions}
        onChange={(value) => set("accessConditions", value)}
        showTranslations={showTranslations}
        multiline
      />

      <label className="flex min-h-11 items-center gap-3 font-bold">
        <input
          id={id("requiresAppointment")}
          type="checkbox"
          className="size-6 accent-primary"
          checked={service.requiresAppointment}
          onChange={(event) => set("requiresAppointment", event.target.checked)}
        />
        {form.fields.requiresAppointment}
      </label>

      {service.requiresAppointment ? (
        <I18nField
          id={id("appointmentInfo")}
          label={form.fields.appointmentInfo}
          value={service.appointmentInfo}
          onChange={(value) => set("appointmentInfo", value)}
          showTranslations={showTranslations}
          multiline
        />
      ) : null}

      <div className="grid gap-5 md:grid-cols-2">
        <SelectField
          id={id("womenSpecific")}
          label={form.fields.womenSpecific}
          value={service.womenSpecific}
          onChange={(event) => set("womenSpecific", event.target.value as WomenSpecific)}
        >
          {womenSpecificValues.map((value) => (
            <option key={value} value={value}>
              {form.women[value]}
            </option>
          ))}
        </SelectField>
        <SelectField
          id={id("petsPolicy")}
          label={form.fields.petsPolicy}
          value={service.petsPolicy}
          onChange={(event) => set("petsPolicy", event.target.value as PetsPolicy)}
        >
          {petsPolicies.map((value) => (
            <option key={value} value={value}>
              {form.pets[value]}
            </option>
          ))}
        </SelectField>
      </div>

      {service.womenSpecific !== "none" ? (
        <I18nField
          id={id("womenInfo")}
          label={form.fields.womenInfo}
          value={service.womenInfo}
          onChange={(value) => set("womenInfo", value)}
          showTranslations={showTranslations}
        />
      ) : null}

      {canRemove ? (
        <div>
          <Button variant="danger" onClick={onRemove} aria-label={`${form.actions.removeService}: ${title}`}>
            <Trash2 aria-hidden="true" className="size-5" />
            {form.actions.removeService}
          </Button>
        </div>
      ) : null}
    </fieldset>
  );
}
