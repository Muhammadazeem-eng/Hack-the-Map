import type { resources, serviceHours, services } from "@/db/schema";
import type { HoursInput, ResourceInput, ServiceInput } from "@/lib/validation/resource";

/**
 * Pure conversions between the form shape (ResourceInput) and database rows.
 * No database access here, so these can be unit tested.
 */

type ResourceRow = typeof resources.$inferSelect;
type ServiceRow = typeof services.$inferSelect;
type HoursRow = typeof serviceHours.$inferSelect;

export type LiveService = ServiceRow & { typeSlug: string; hours: HoursRow[] };
export type LiveResource = { resource: ResourceRow; services: LiveService[] };

const orUndefined = <T>(value: T | null): T | undefined => (value === null ? undefined : value);
const orNull = <T>(value: T | undefined): T | null => (value === undefined ? null : value);

/** Hours in day and time order, with exact repeats removed. */
function sortHours(hours: HoursInput[]): HoursInput[] {
  const unique = new Map(hours.map((hour) => [`${hour.weekday} ${hour.opens} ${hour.closes}`, hour]));
  return [...unique.values()].sort((a, b) => a.weekday - b.weekday || a.opens.localeCompare(b.opens));
}

/** The published version of a resource, in the shape the forms edit. */
export function liveToInput(live: LiveResource): ResourceInput {
  const { resource } = live;
  return {
    name: resource.name,
    address: resource.address,
    postalCode: orUndefined(resource.postalCode),
    district: resource.district,
    lat: orUndefined(resource.lat),
    lng: orUndefined(resource.lng),
    phone: orUndefined(resource.phone),
    email: orUndefined(resource.email),
    website: orUndefined(resource.website),
    howToGetThere: orUndefined(resource.howToGetThere),
    notes: orUndefined(resource.notes),
    internalNotes: orUndefined(resource.internalNotes),
    contactPerson: orUndefined(resource.contactPerson),
    contactEmail: orUndefined(resource.contactEmail),
    services: [...live.services]
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map(
        (service): ServiceInput => ({
          type: service.typeSlug,
          description: orUndefined(service.description),
          hours: sortHours(
            service.hours.map((h) => ({ weekday: h.weekday, opens: h.opens, closes: h.closes })),
          ),
          hoursNote: orUndefined(service.hoursNote),
          accessConditions: orUndefined(service.accessConditions),
          requiresAppointment: service.requiresAppointment,
          appointmentInfo: orUndefined(service.appointmentInfo),
          womenSpecific: service.womenSpecific,
          womenInfo: orUndefined(service.womenInfo),
          petsPolicy: service.petsPolicy,
        }),
      ),
  };
}

/** Columns of the resources table that come from the form. */
export function inputToResourceColumns(input: ResourceInput) {
  return {
    name: input.name,
    address: input.address,
    postalCode: orNull(input.postalCode),
    district: input.district,
    lat: orNull(input.lat),
    lng: orNull(input.lng),
    phone: orNull(input.phone),
    email: orNull(input.email),
    website: orNull(input.website),
    howToGetThere: orNull(input.howToGetThere),
    notes: orNull(input.notes),
    internalNotes: orNull(input.internalNotes),
    contactPerson: orNull(input.contactPerson),
    contactEmail: orNull(input.contactEmail),
  };
}

export class UnknownServiceTypeError extends Error {
  constructor(public readonly slug: string) {
    super(`Unknown service type: ${slug}`);
    this.name = "UnknownServiceTypeError";
  }
}

/**
 * Rows for the services table, with each service's hours alongside.
 * A service keeps its active flag when a service of the same type existed before,
 * so validating an update does not silently reactivate something staff turned off.
 * A resource can have several services of one type (breakfast and dinner), so
 * the previous flags are matched in order within each type.
 */
export function inputToServiceRows(
  input: ResourceInput,
  typeIdBySlug: ReadonlyMap<string, string>,
  previousActiveByTypeId: ReadonlyMap<string, readonly boolean[]> = new Map(),
) {
  const seenPerType = new Map<string, number>();
  return input.services.map((service, index) => {
    const serviceTypeId = typeIdBySlug.get(service.type);
    if (!serviceTypeId) throw new UnknownServiceTypeError(service.type);
    const position = seenPerType.get(serviceTypeId) ?? 0;
    seenPerType.set(serviceTypeId, position + 1);
    return {
      row: {
        serviceTypeId,
        description: orNull(service.description),
        accessConditions: orNull(service.accessConditions),
        requiresAppointment: service.requiresAppointment,
        appointmentInfo: orNull(service.appointmentInfo),
        womenSpecific: service.womenSpecific,
        womenInfo: orNull(service.womenInfo),
        petsPolicy: service.petsPolicy,
        hoursNote: orNull(service.hoursNote),
        isActive: previousActiveByTypeId.get(serviceTypeId)?.[position] ?? true,
        sortOrder: index,
      },
      hours: sortHours(service.hours),
    };
  });
}

/** Removes the fields an outside organisation may never set or see. */
export function stripInternalFields(input: ResourceInput): ResourceInput {
  // The keys are left out entirely, not set to undefined, so even their names
  // do not travel to the browser of someone outside Arrels.
  const { internalNotes: _notes, contactPerson: _person, contactEmail: _email, ...rest } = input;
  void _notes;
  void _person;
  void _email;
  return rest;
}
