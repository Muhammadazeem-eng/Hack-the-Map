import type { PublicHours } from "@/lib/guide/public-resource";

/** "09:00" becomes "9:00", the way times are written on the printed guide. */
export function formatTime(time: string): string {
  return time.replace(/^0(\d)/, "$1");
}

/** A closing time earlier than the opening time means the next day. */
export function closesNextDay(hours: PublicHours): boolean {
  return hours.closes < hours.opens;
}

export type DayHours = { weekday: number; periods: PublicHours[] };

/** Every day of the week in order, each with its opening periods (possibly none). */
export function hoursByDay(hours: PublicHours[]): DayHours[] {
  return [1, 2, 3, 4, 5, 6, 7].map((weekday) => ({
    weekday,
    periods: hours.filter((hour) => hour.weekday === weekday).sort((a, b) => a.opens.localeCompare(b.opens)),
  }));
}

export type HoursGroup = { from: number; to: number; periods: PublicHours[] };

/**
 * Consecutive days with the same hours as one line ("Monday to Friday"), which
 * is shorter to read and takes less space in print.
 */
export function groupHours(hours: PublicHours[]): HoursGroup[] {
  const groups: HoursGroup[] = [];
  const signature = (periods: PublicHours[]) => periods.map((p) => `${p.opens}-${p.closes}`).join(",");
  for (const day of hoursByDay(hours)) {
    const last = groups[groups.length - 1];
    if (last && last.to === day.weekday - 1 && signature(last.periods) === signature(day.periods)) {
      last.to = day.weekday;
    } else {
      groups.push({ from: day.weekday, to: day.weekday, periods: day.periods });
    }
  }
  return groups;
}

/** A link that opens the place in Google Maps. */
export function googleMapsUrl(resource: { name: string; address: string; lat: number | null; lng: number | null }): string {
  const query =
    resource.lat !== null && resource.lng !== null
      ? `${resource.lat},${resource.lng}`
      : `${resource.address}, Barcelona`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

/** "09:00" becomes "9" and "09:30" stays "9:30": short enough for a week strip. */
export function compactTime(time: string): string {
  const short = formatTime(time);
  return short.endsWith(":00") ? short.slice(0, -3) : short;
}

/** "9–13" for one period. */
export function compactPeriod(period: Pick<PublicHours, "opens" | "closes">): string {
  return `${compactTime(period.opens)}–${compactTime(period.closes)}`;
}

/**
 * Opening hours on one line, with short day names: "L–V 8:00–14:00 · S 9:00–13:00".
 * Days with no hours are left out.
 */
export function hoursSummary(hours: PublicHours[], shortDays: Record<string, string>): string {
  return groupHours(hours)
    .filter((group) => group.periods.length > 0)
    .map((group) => {
      const days = group.from === group.to ? shortDays[String(group.from)] : `${shortDays[String(group.from)]}–${shortDays[String(group.to)]}`;
      const times = group.periods.map((period) => `${formatTime(period.opens)}–${formatTime(period.closes)}`).join(", ");
      return `${days} ${times}`;
    })
    .join(" · ");
}
