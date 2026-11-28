export const locales = ["es", "ca", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "es";

/** Translatable text. Spanish is the source language and the fallback. */
export type I18nText = { es: string; ca?: string; en?: string };

export const revisionStatuses = ["draft", "pending", "published", "rejected"] as const;
export type RevisionStatus = (typeof revisionStatuses)[number];

export const revisionSources = ["staff", "external"] as const;
export type RevisionSource = (typeof revisionSources)[number];

export const womenSpecificValues = ["none", "exclusive", "separate"] as const;
export type WomenSpecific = (typeof womenSpecificValues)[number];

export const petsPolicies = ["allowed", "at_door", "not_allowed", "unknown"] as const;
export type PetsPolicy = (typeof petsPolicies)[number];

/** 1 is Monday, 7 is Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7;
export const weekdays: Weekday[] = [1, 2, 3, 4, 5, 6, 7];
