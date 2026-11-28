import form from "@/i18n/form.es.json";
import type { PetsPolicy, WomenSpecific } from "@/lib/types";
import type { ResourceInput } from "@/lib/validation/resource";

/**
 * The shape the resource form keeps in React state. Everything is a string or a
 * boolean so inputs stay controlled; toPayload() turns it into what the schema expects.
 */

export type I18nValue = { es: string; ca: string; en: string };
export type FormHours = { key: string; weekday: number; opens: string; closes: string };

export type FormService = {
  key: string;
  type: string;
  description: I18nValue;
  hours: FormHours[];
  hoursNote: I18nValue;
  accessConditions: I18nValue;
  requiresAppointment: boolean;
  appointmentInfo: I18nValue;
  womenSpecific: WomenSpecific;
  womenInfo: I18nValue;
  petsPolicy: PetsPolicy;
};

export type FormValues = {
  name: string;
  address: string;
  postalCode: string;
  district: string;
  lat: string;
  lng: string;
  phone: string;
  email: string;
  website: string;
  howToGetThere: I18nValue;
  notes: I18nValue;
  internalNotes: string;
  contactPerson: string;
  contactEmail: string;
  services: FormService[];
};

export type FieldError = { path: string; message: string };
export type FormResult = { errors?: FieldError[]; formError?: string };

let counter = 0;
export const nextKey = () => `k${(counter += 1)}`;

const i18n = (value?: { es: string; ca?: string; en?: string }): I18nValue => ({
  es: value?.es ?? "",
  ca: value?.ca ?? "",
  en: value?.en ?? "",
});

export function emptyService(): FormService {
  return {
    key: nextKey(),
    type: "",
    description: i18n(),
    hours: [],
    hoursNote: i18n(),
    accessConditions: i18n(),
    requiresAppointment: false,
    appointmentInfo: i18n(),
    womenSpecific: "none",
    womenInfo: i18n(),
    petsPolicy: "unknown",
  };
}

export function toFormValues(input?: ResourceInput): FormValues {
  if (!input) {
    return {
      name: "",
      address: "",
      postalCode: "",
      district: "",
      lat: "",
      lng: "",
      phone: "",
      email: "",
      website: "",
      howToGetThere: i18n(),
      notes: i18n(),
      internalNotes: "",
      contactPerson: "",
      contactEmail: "",
      services: [emptyService()],
    };
  }
  return {
    name: input.name,
    address: input.address,
    postalCode: input.postalCode ?? "",
    district: input.district,
    lat: input.lat === undefined ? "" : String(input.lat),
    lng: input.lng === undefined ? "" : String(input.lng),
    phone: input.phone ?? "",
    email: input.email ?? "",
    website: input.website ?? "",
    howToGetThere: i18n(input.howToGetThere),
    notes: i18n(input.notes),
    internalNotes: input.internalNotes ?? "",
    contactPerson: input.contactPerson ?? "",
    contactEmail: input.contactEmail ?? "",
    services: input.services.map((service) => ({
      key: nextKey(),
      type: service.type,
      description: i18n(service.description),
      hours: service.hours.map((hour) => ({ key: nextKey(), ...hour })),
      hoursNote: i18n(service.hoursNote),
      accessConditions: i18n(service.accessConditions),
      requiresAppointment: service.requiresAppointment,
      appointmentInfo: i18n(service.appointmentInfo),
      womenSpecific: service.womenSpecific,
      womenInfo: i18n(service.womenInfo),
      petsPolicy: service.petsPolicy,
    })),
  };
}

const toNumber = (value: string): number | undefined => {
  const trimmed = value.trim().replace(",", ".");
  if (trimmed === "") return undefined;
  const parsed = Number(trimmed);
  // An unreadable number is sent as NaN so validation reports it instead of dropping it.
  return Number.isFinite(parsed) ? parsed : Number.NaN;
};

/** What is sent to the server. The Zod schema treats empty strings as "not given". */
export function toPayload(values: FormValues, includeInternal = true) {
  const { internalNotes, contactPerson, contactEmail, ...publicValues } = values;
  return {
    ...publicValues,
    // Internal fields are not even named in what an outside organisation sends.
    ...(includeInternal ? { internalNotes, contactPerson, contactEmail } : {}),
    lat: toNumber(values.lat),
    lng: toNumber(values.lng),
    // React list keys are dropped; they mean nothing to the server.
    services: values.services.map((service) => ({
      ...service,
      key: undefined,
      hours: service.hours.map((hour) => ({ weekday: hour.weekday, opens: hour.opens, closes: hour.closes })),
    })),
  };
}

/** Stable DOM id for the control that edits a path such as ["services", 0, "type"]. */
export function fieldId(path: ReadonlyArray<string | number>): string {
  return `f-${path.join("-")}`;
}

const errorMessages: Record<string, string> = form.errors;

/** Turns validation issues into Spanish messages keyed by field id. */
export function issuesToErrors(
  issues: ReadonlyArray<{ path: ReadonlyArray<PropertyKey> }>,
): FieldError[] {
  const seen = new Set<string>();
  const errors: FieldError[] = [];
  for (const issue of issues) {
    const path = issue.path.filter((part): part is string | number => typeof part !== "symbol");
    const id = fieldId(path);
    if (seen.has(id)) continue;
    seen.add(id);
    const last = [...path].reverse().find((part) => typeof part === "string") ?? "default";
    errors.push({ path: id, message: errorMessages[last] ?? errorMessages.default });
  }
  return errors;
}
