import { CalendarCheck, Info } from "lucide-react";
import { ServiceIcon } from "@/components/guide/ServiceIcon";
import { WeekStrip } from "@/components/guide/WeekStrip";
import type { PublicService } from "@/lib/guide/public-resource";
import { format, pick, type Dictionary, type Locale } from "@/lib/i18n";

type Props = { service: PublicService; today: number; locale: Locale; dictionary: Dictionary };

function Note({ children }: { children: string }) {
  return (
    <p className="flex items-start gap-2 whitespace-pre-line text-base">
      <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
      <span className="min-w-0 break-words">{children}</span>
    </p>
  );
}

/** One service on the resource sheet: what it is, when it opens and what to know before going. */
export function ServiceSection({ service, today, locale, dictionary }: Props) {
  const { resource, guide } = dictionary;
  const name = pick(service.type.name, locale);
  const description = pick(service.description, locale);
  const hoursNote = pick(service.hoursNote, locale);
  const access = pick(service.accessConditions, locale);
  const appointment = pick(service.appointmentInfo, locale);

  return (
    <section className="flex flex-col gap-3 rounded-lg border-2 border-ink bg-card p-3">
      <h3 className="flex items-center gap-2 text-xl font-bold">
        <ServiceIcon name={service.type.icon} className="size-6 shrink-0" />
        {name}
      </h3>
      {description ? <p className="whitespace-pre-line break-words">{description}</p> : null}

      {service.hours.length ? (
        <WeekStrip hours={service.hours} today={today} label={format(guide.serviceHours, { service: name })} dictionary={dictionary} />
      ) : null}
      {hoursNote ? <Note>{hoursNote}</Note> : null}
      {!service.hours.length && !hoursNote ? <Note>{resource.checkHours}</Note> : null}

      {service.requiresAppointment ? (
        <p className="flex items-start gap-2 text-base font-bold">
          <CalendarCheck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
          <span className="min-w-0 break-words">
            {resource.appointmentRequired}
            {appointment ? <span className="block font-normal">{appointment}</span> : null}
          </span>
        </p>
      ) : null}
      {access ? <Note>{access}</Note> : null}
    </section>
  );
}
