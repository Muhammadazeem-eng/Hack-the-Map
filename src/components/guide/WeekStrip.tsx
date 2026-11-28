import { cn } from "@/lib/cn";
import { compactPeriod, hoursByDay } from "@/lib/guide/hours";
import type { PublicHours } from "@/lib/guide/public-resource";
import type { Dictionary } from "@/lib/i18n";

type Props = { hours: PublicHours[]; today: number; label: string; dictionary: Dictionary };

/** The seven days side by side, each with its hours. A closed day says so; today is marked in words. */
export function WeekStrip({ hours, today, label, dictionary }: Props) {
  const { weekdays, weekdaysShort, guide } = dictionary;
  const full: Record<string, string> = weekdays;
  const short: Record<string, string> = weekdaysShort;

  return (
    <ul aria-label={label} className="grid grid-cols-7 gap-1">
      {hoursByDay(hours).map((day) => {
        const isToday = day.weekday === today;
        const closed = day.periods.length === 0;
        return (
          <li
            key={day.weekday}
            className={cn(
              "flex min-w-0 flex-col items-center rounded px-0.5 py-1 text-center text-sm leading-tight",
              isToday ? "bg-ink text-on-ink" : closed ? "border border-dashed border-ink" : "bg-surface",
            )}
          >
            <span className="font-bold">
              <span aria-hidden="true">{short[String(day.weekday)]}</span>
              <span className="sr-only">{full[String(day.weekday)]}</span>
              {isToday ? <span className="block text-xs font-bold uppercase">{guide.today}</span> : null}
            </span>
            {closed ? (
              <span>
                <span aria-hidden="true">—</span>
                <span className="sr-only">{guide.closedDay}</span>
              </span>
            ) : (
              day.periods.map((period) => (
                <span key={period.opens} className="tabular-nums">
                  {compactPeriod(period)}
                </span>
              ))
            )}
          </li>
        );
      })}
    </ul>
  );
}
