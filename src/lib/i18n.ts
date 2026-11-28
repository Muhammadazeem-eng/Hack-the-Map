import type es from "@/i18n/es.json";
import { defaultLocale, locales, type I18nText, type Locale } from "@/lib/types";

export { defaultLocale, locales, type Locale };

export type Dictionary = typeof es;

const loaders: Record<Locale, () => Promise<Dictionary>> = {
  es: () => import("@/i18n/es.json").then((m) => m.default),
  ca: () => import("@/i18n/ca.json").then((m) => m.default),
  en: () => import("@/i18n/en.json").then((m) => m.default),
};

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function getDictionary(locale: Locale): Promise<Dictionary> {
  return loaders[locale]();
}

/**
 * Returns translatable content in the requested language.
 * Falls back to Spanish, the source language, when a translation is missing.
 */
export function pick(text: I18nText | null | undefined, locale: Locale): string {
  if (!text) return "";
  const value = text[locale];
  if (typeof value === "string" && value.trim() !== "") return value;
  return text.es ?? "";
}

/** Replaces {name} placeholders in a dictionary string. */
export function format(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

export const localeNames: Record<Locale, string> = {
  es: "Castellano",
  ca: "Català",
  en: "English",
};

/** BCP 47 tags for date formatting. */
export const localeTags: Record<Locale, string> = {
  es: "es-ES",
  ca: "ca-ES",
  en: "en-GB",
};
