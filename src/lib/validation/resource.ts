import { z } from "zod";
import { barcelonaBounds, districtSlugs } from "@/data/districts";
import { petsPolicies, womenSpecificValues } from "@/lib/types";

const SHORT = 200;
const LONG = 2000;

/** Empty strings from forms become undefined so optional fields stay optional. */
const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalText = (max: number) =>
  z.preprocess(emptyToUndefined, z.string().trim().max(max).optional());

/** Translatable text: Spanish is required, Catalan and English are optional. */
const i18nText = z.object({
  es: z.string().trim().min(1).max(LONG),
  ca: optionalText(LONG),
  en: optionalText(LONG),
});

/** A translatable field that may be left out. An empty Spanish value means "not given". */
const optionalI18nText = z.preprocess((value) => {
  if (value === null || value === undefined) return undefined;
  if (typeof value === "object" && "es" in value) {
    const es = (value as { es: unknown }).es;
    if (typeof es !== "string" || es.trim() === "") return undefined;
  }
  return value;
}, i18nText.optional());

const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:MM");

/**
 * One opening period. A closing time earlier than the opening time means the
 * service closes the next day (a night shelter open 21:00 to 08:00), so only an
 * identical opening and closing time is rejected.
 */
export const hoursInputSchema = z
  .object({
    weekday: z.number().int().min(1).max(7),
    opens: time,
    closes: time,
  })
  .refine((h) => h.opens !== h.closes, {
    message: "Opening and closing time cannot be the same",
    path: ["closes"],
  });

/**
 * A web address that is safe to use as a link. z.url() alone accepts
 * "javascript:" and "data:" addresses, which would run code when clicked.
 */
const webUrl = z
  .url()
  .max(SHORT)
  .refine((value) => /^https?:\/\//i.test(value), { message: "Use an address that starts with https://" });

export const serviceInputSchema = z.object({
  /** Slug of a row in service_types. */
  type: z.string().trim().min(1, "Choose a type of service").max(60),
  description: optionalI18nText,
  hours: z.array(hoursInputSchema).max(28).default([]),
  hoursNote: optionalI18nText,
  accessConditions: optionalI18nText,
  requiresAppointment: z.boolean().default(false),
  appointmentInfo: optionalI18nText,
  womenSpecific: z.enum(womenSpecificValues).default("none"),
  womenInfo: optionalI18nText,
  petsPolicy: z.enum(petsPolicies).default("unknown"),
});

export const resourceInputSchema = z
  .object({
  name: z.string().trim().min(1, "Enter the name of the resource").max(SHORT),
  address: z.string().trim().min(1, "Enter the address").max(SHORT),
  postalCode: optionalText(10),
  district: z.enum(districtSlugs, { error: "Choose a district" }),
  lat: z.number().min(barcelonaBounds.minLat).max(barcelonaBounds.maxLat).optional(),
  lng: z.number().min(barcelonaBounds.minLng).max(barcelonaBounds.maxLng).optional(),
  phone: optionalText(40),
  email: z.preprocess(emptyToUndefined, z.email().max(SHORT).optional()),
  website: z.preprocess(emptyToUndefined, webUrl.optional()),
  howToGetThere: optionalI18nText,
  notes: optionalI18nText,

  // Internal use only. Never shown publicly.
  internalNotes: optionalText(LONG),
  contactPerson: optionalText(SHORT),
  contactEmail: z.preprocess(emptyToUndefined, z.email().max(SHORT).optional()),

  services: z.array(serviceInputSchema).min(1, "Add at least one service").max(20),
  })
  // A position needs both numbers. One without the other cannot be shown on a map.
  .refine((value) => (value.lat === undefined) === (value.lng === undefined), {
    message: "Give both latitude and longitude, or neither",
    path: ["lng"],
  });

export type HoursInput = z.infer<typeof hoursInputSchema>;
export type ServiceInput = z.infer<typeof serviceInputSchema>;
export type ResourceInput = z.infer<typeof resourceInputSchema>;
/** The shape accepted before defaults are filled in. Used by forms and seed data. */
export type ResourceInputRaw = z.input<typeof resourceInputSchema>;

/** Fields an outside organisation may never set. */
export const internalFieldNames = ["internalNotes", "contactPerson", "contactEmail"] as const;
