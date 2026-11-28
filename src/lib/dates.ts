/** A date as "28 de noviembre de 2026" in the given language. */
export function formatDate(date: Date, localeTag = "es-ES"): string {
  return new Intl.DateTimeFormat(localeTag, { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Madrid" }).format(date);
}
