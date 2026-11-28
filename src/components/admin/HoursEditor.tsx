"use client";

import { CalendarRange, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import es from "@/i18n/es.json";
import form from "@/i18n/form.es.json";
import { fieldId, nextKey, type FormHours } from "@/lib/form-state";
import { weekdays } from "@/lib/types";

type Props = {
  serviceIndex: number;
  hours: FormHours[];
  onChange: (hours: FormHours[]) => void;
  errorFor: (id: string) => string | undefined;
};

const control = "min-h-12 rounded-xl border-2 border-border bg-card px-3 py-2 text-foreground";
const weekdayNames: Record<string, string> = es.weekdays;

/** Opening hours as rows of day, opening time and closing time. */
export function HoursEditor({ serviceIndex, hours, onChange, errorFor }: Props) {
  const update = (key: string, patch: Partial<FormHours>) =>
    onChange(hours.map((hour) => (hour.key === key ? { ...hour, ...patch } : hour)));

  const addRow = () => {
    const last = hours[hours.length - 1];
    onChange([
      ...hours,
      {
        key: nextKey(),
        weekday: last ? Math.min(last.weekday + 1, 7) : 1,
        opens: last?.opens ?? "09:00",
        closes: last?.closes ?? "14:00",
      },
    ]);
  };

  // Common case: the same hours from Monday to Friday.
  const fillWeekdays = () => {
    const template = hours[0] ?? { opens: "09:00", closes: "14:00" };
    onChange([1, 2, 3, 4, 5].map((weekday) => ({ key: nextKey(), weekday, opens: template.opens, closes: template.closes })));
  };

  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="font-bold">{form.fields.hours}</legend>
      <p className="text-base text-muted-foreground">{form.fields.hoursHint}</p>
      {hours.length === 0 ? <p className="text-base text-muted-foreground">{form.noHours}</p> : null}
      <ul className="flex flex-col gap-3">
        {hours.map((hour, index) => {
          const base = ["services", serviceIndex, "hours", index];
          const closesError = errorFor(fieldId([...base, "closes"])) ?? errorFor(fieldId([...base, "opens"]));
          return (
            <li key={hour.key} className="flex flex-col gap-1">
              <div className="flex flex-wrap items-end gap-2">
                <label className="flex flex-col gap-1 text-base">
                  <span className="font-bold">{form.fields.weekday}</span>
                  <select
                    id={fieldId([...base, "weekday"])}
                    className={control}
                    value={hour.weekday}
                    onChange={(event) => update(hour.key, { weekday: Number(event.target.value) })}
                  >
                    {weekdays.map((day) => (
                      <option key={day} value={day}>
                        {weekdayNames[String(day)]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-base">
                  <span className="font-bold">{form.fields.opens}</span>
                  <input
                    id={fieldId([...base, "opens"])}
                    type="time"
                    className={control}
                    value={hour.opens}
                    onChange={(event) => update(hour.key, { opens: event.target.value })}
                  />
                </label>
                <label className="flex flex-col gap-1 text-base">
                  <span className="font-bold">{form.fields.closes}</span>
                  <input
                    id={fieldId([...base, "closes"])}
                    type="time"
                    className={control}
                    aria-invalid={closesError ? true : undefined}
                    value={hour.closes}
                    onChange={(event) => update(hour.key, { closes: event.target.value })}
                  />
                </label>
                <Button
                  variant="secondary"
                  aria-label={`${form.actions.removeHours}: ${weekdayNames[String(hour.weekday)]} ${hour.opens}`}
                  onClick={() => onChange(hours.filter((item) => item.key !== hour.key))}
                >
                  <Trash2 aria-hidden="true" className="size-5" />
                  <span className="sr-only sm:not-sr-only">{form.actions.removeHours}</span>
                </Button>
              </div>
              {closesError ? (
                <p role="alert" className="font-bold text-danger">
                  {closesError}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" onClick={addRow}>
          <Plus aria-hidden="true" className="size-5" />
          {form.actions.addHours}
        </Button>
        <Button variant="secondary" onClick={fillWeekdays}>
          <CalendarRange aria-hidden="true" className="size-5" />
          {form.actions.weekdays}
        </Button>
      </div>
    </fieldset>
  );
}
