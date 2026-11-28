/**
 * When a resource's information is due for another look. Arrels checks every
 * resource with its organisation twice a year.
 */
export const REVIEW_INTERVAL_MONTHS = 6;

const DAY = 24 * 60 * 60 * 1000;

/** Whole months between two dates, by the calendar. */
export function monthsBetween(from: Date, to: Date): number {
  const months = (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + (to.getUTCMonth() - from.getUTCMonth());
  return to.getUTCDate() < from.getUTCDate() ? months - 1 : months;
}

/** A resource never reviewed, or reviewed longer ago than the interval, needs a review. */
export function reviewExpired(lastReviewedAt: Date | null, now: Date, intervalMonths = REVIEW_INTERVAL_MONTHS): boolean {
  if (!lastReviewedAt) return true;
  return monthsBetween(lastReviewedAt, now) >= intervalMonths;
}

/** "hace 3 semanas", "hace 14 meses": how long ago, in Spanish, for the back office. */
export function ageText(date: Date, now: Date): string {
  const days = Math.max(0, Math.floor((now.getTime() - date.getTime()) / DAY));
  const relative = new Intl.RelativeTimeFormat("es", { numeric: "auto" });
  if (days < 1) return "hoy";
  if (days < 14) return relative.format(-days, "day");
  if (days < 60) return relative.format(-Math.floor(days / 7), "week");
  return relative.format(-Math.max(2, monthsBetween(date, now)), "month");
}
