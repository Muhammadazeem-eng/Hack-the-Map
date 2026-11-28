import { CalendarCheck, CalendarX, Clock, DoorOpen, PawPrint, Venus } from "lucide-react";
import type { ReactNode } from "react";
import { HoursTable } from "@/components/guide/HoursTable";
import { ServiceIcon } from "@/components/guide/ServiceIcon";
import type { PublicService } from "@/lib/guide/public-resource";
import { pick, type Dictionary, type Locale } from "@/lib/i18n";

function Fact({ icon, title, children }: { icon: ReactNode; title: string; children: ReactNode }) {
  return (
    <div className="flex gap-3">
      <span className="mt-0.5 shrink-0 text-primary">{icon}</span>
      <div>
        <h4 className="font-bold">{title}</h4>
        <div className="whitespace-pre-line">{children}</div>
      </div>
    </div>
  );
}

/** One service on the resource sheet: what it is, when it opens and who can use it. */
export function ServiceSection({ service, locale, dictionary }: { service: PublicService; locale: Locale; dictionary: Dictionary }) {
  const { resource } = dictionary;
  const description = pick(service.description, locale);
  const hoursNote = pick(service.hoursNote, locale);
  const access = pick(service.accessConditions, locale);
  const appointment = pick(service.appointmentInfo, locale);
  const women = pick(service.womenInfo, locale);

  const petsText =
    service.petsPolicy === "allowed"
      ? resource.petsAllowed
      : service.petsPolicy === "at_door"
        ? resource.petsAtDoor
        : service.petsPolicy === "not_allowed"
          ? resource.petsNotAllowed
          : null;
  const womenText =
    service.womenSpecific === "exclusive"
      ? resource.womenExclusive
      : service.womenSpecific === "separate"
        ? resource.womenSeparate
        : null;

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border-soft bg-card p-4 shadow-card md:p-6">
      <h3 className="flex items-center gap-3 text-2xl font-bold">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <ServiceIcon name={service.type.icon} className="size-6" />
        </span>
        {pick(service.type.name, locale)}
      </h3>
      {description ? <p className="whitespace-pre-line">{description}</p> : null}

      <Fact icon={<Clock aria-hidden="true" className="size-6" />} title={resource.hours}>
        {service.hours.length ? <HoursTable hours={service.hours} dictionary={dictionary} /> : null}
        {hoursNote ? <p className={service.hours.length ? "mt-2" : undefined}>{hoursNote}</p> : null}
        {!service.hours.length && !hoursNote ? <p>{resource.checkHours}</p> : null}
      </Fact>

      {access ? (
        <Fact icon={<DoorOpen aria-hidden="true" className="size-6" />} title={resource.accessConditions}>
          {access}
        </Fact>
      ) : null}

      <Fact
        icon={
          service.requiresAppointment ? (
            <CalendarCheck aria-hidden="true" className="size-6" />
          ) : (
            <CalendarX aria-hidden="true" className="size-6" />
          )
        }
        title={resource.appointment}
      >
        <p>{service.requiresAppointment ? resource.appointmentRequired : resource.noAppointment}</p>
        {appointment ? <p>{appointment}</p> : null}
      </Fact>

      {womenText ? (
        <Fact icon={<Venus aria-hidden="true" className="size-6" />} title={resource.women}>
          <p>{womenText}</p>
          {women ? <p>{women}</p> : null}
        </Fact>
      ) : null}

      {petsText ? (
        <Fact icon={<PawPrint aria-hidden="true" className="size-6" />} title={resource.pets}>
          {petsText}
        </Fact>
      ) : null}
    </section>
  );
}
