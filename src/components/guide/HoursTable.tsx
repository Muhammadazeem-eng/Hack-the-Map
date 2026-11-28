import { closesNextDay, formatTime, hoursByDay } from "@/lib/guide/hours";
import type { PublicHours } from "@/lib/guide/public-resource";
import type { Dictionary } from "@/lib/i18n";

/** Opening hours with every day written out. A closed day says so; it is never left blank. */
export function HoursTable({ hours, dictionary }: { hours: PublicHours[]; dictionary: Dictionary }) {
  const { resource, weekdays, common } = dictionary;
  const names: Record<string, string> = weekdays;

  return (
    <table className="w-full max-w-md border-collapse text-left">
      <caption className="sr-only">{resource.hours}</caption>
      <tbody>
        {hoursByDay(hours).map((day) => (
          <tr key={day.weekday} className="border-b border-border-soft align-top last:border-b-0">
            <th scope="row" className="py-1.5 pr-4 font-bold">
              {names[String(day.weekday)]}
            </th>
            <td className="py-1.5 tabular-nums">
              {day.periods.length === 0 ? (
                <span className="text-muted-foreground">{resource.closed}</span>
              ) : (
                day.periods.map((period) => (
                  <span key={period.opens} className="block">
                    {formatTime(period.opens)} {common.to} {formatTime(period.closes)}
                    {closesNextDay(period) ? ` ${resource.nextDay}` : ""}
                  </span>
                ))
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
