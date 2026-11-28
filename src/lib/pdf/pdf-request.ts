import { parseFilters, type GuideFilters } from "@/lib/guide/filters";
import { defaultLocale, isLocale, type Locale } from "@/lib/i18n";

export type PdfFields = Record<string, string | string[]>;

/**
 * Form fields as a plain object, in the same shape as the query string of the
 * GET link. A field sent more than once becomes a list; files are ignored.
 */
export function formFields(form: FormData): PdfFields {
  const fields: PdfFields = {};
  for (const key of new Set(form.keys())) {
    const values = form.getAll(key).filter((value): value is string => typeof value === "string");
    if (values.length === 1) fields[key] = values[0];
    else if (values.length > 1) fields[key] = values;
  }
  return fields;
}

/** Language and filters of a PDF request, the same for the GET link and the POST form. */
export function pdfSelection(fields: PdfFields): { locale: Locale; filters: GuideFilters } {
  const requested = typeof fields.locale === "string" ? fields.locale : defaultLocale;
  const locale = isLocale(requested) ? requested : defaultLocale;
  // Sorted, so the same selection in a different order shares one cached file.
  const parsed = parseFilters(fields);
  return { locale, filters: { types: [...parsed.types].sort(), districts: [...parsed.districts].sort() } };
}
