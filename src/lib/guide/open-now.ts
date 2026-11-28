import type { FilterableResource, PublicHours } from "@/lib/guide/public-resource";

/**
 * Whether a place is open at a given moment, from its opening hours.
 * Times are Barcelona's, whatever the visitor's or the server's clock says.
 */

/** A moment in Barcelona: weekday 1 (Monday) to 7 (Sunday) and minutes since midnight. */
export type Moment = { weekday: number; minutes: number };

export type OpenStatus =
  | { state: "open"; closes: string }
  | { state: "later"; opens: string }
  | { state: "closed"; opens: string; weekday: number; tomorrow: boolean }
  /** No structured hours: the place may only have a note such as "ask at reception". */
  | { state: "unknown" };

const toMinutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** The current moment in Barcelona. */
export function barcelonaNow(date: Date = new Date()): Moment {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Madrid",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(date);
  const get = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  const weekday = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday")) + 1;
  return { weekday, minutes: (Number(get("hour")) % 24) * 60 + Number(get("minute")) };
}

const previousDay = (weekday: number) => (weekday === 1 ? 7 : weekday - 1);
const nextDay = (weekday: number) => (weekday === 7 ? 1 : weekday + 1);

/** Status from one list of opening periods. A closing time before the opening time means the next day. */
export function openStatus(hours: PublicHours[], now: Moment): OpenStatus {
  if (hours.length === 0) return { state: "unknown" };

  // Open now: a period of today that contains this minute, or one from
  // yesterday that runs past midnight.
  let closes: string | null = null;
  for (const period of hours) {
    const from = toMinutes(period.opens);
    const to = toMinutes(period.closes);
    const overnight = to <= from;
    const today = period.weekday === now.weekday && now.minutes >= from && (overnight || now.minutes < to);
    const fromYesterday = overnight && period.weekday === previousDay(now.weekday) && now.minutes < to;
    if ((today || fromYesterday) && (closes === null || period.closes > closes)) closes = period.closes;
  }
  if (closes) return { state: "open", closes };

  // Later today.
  const laterToday = hours
    .filter((period) => period.weekday === now.weekday && toMinutes(period.opens) > now.minutes)
    .sort((a, b) => a.opens.localeCompare(b.opens))[0];
  if (laterToday) return { state: "later", opens: laterToday.opens };

  // The next day it opens, looking up to a week ahead.
  let weekday = now.weekday;
  for (let ahead = 1; ahead <= 7; ahead += 1) {
    weekday = nextDay(weekday);
    const first = hours.filter((period) => period.weekday === weekday).sort((a, b) => a.opens.localeCompare(b.opens))[0];
    if (first) return { state: "closed", opens: first.opens, weekday, tomorrow: ahead === 1 };
  }
  return { state: "unknown" };
}

const rank: Record<OpenStatus["state"], number> = { open: 0, later: 1, closed: 2, unknown: 3 };

/** The most useful status among several: open beats opening later, which beats closed. */
export function bestStatus(statuses: OpenStatus[]): OpenStatus {
  let best: OpenStatus = { state: "unknown" };
  for (const status of statuses) {
    if (rank[status.state] < rank[best.state]) best = status;
    else if (status.state === "open" && best.state === "open" && status.closes > best.closes) best = status;
    else if (status.state === "later" && best.state === "later" && status.opens < best.opens) best = status;
  }
  return best;
}

/**
 * Status of a whole resource. When some service types are being searched for,
 * only those services count: a place whose canteen is open is not "open" for
 * someone looking for a shower.
 */
export function resourceStatus(resource: FilterableResource, now: Moment, types: string[] = []): OpenStatus {
  const relevant = types.length ? resource.services.filter((service) => types.includes(service.type.slug)) : resource.services;
  return bestStatus((relevant.length ? relevant : resource.services).map((service) => openStatus(service.hours, now)));
}

/** Open places first, then those opening later today, then the rest. The order within each group is kept. */
export function sortByOpen<T>(items: T[], status: (item: T) => OpenStatus): T[] {
  return items
    .map((item, index) => ({ item, index, order: rank[status(item).state] }))
    .sort((a, b) => a.order - b.order || a.index - b.index)
    .map(({ item }) => item);
}
