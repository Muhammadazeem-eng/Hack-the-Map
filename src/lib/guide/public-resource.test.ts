import { describe, expect, it } from "vitest";
import { assemblePublicResources, type PublicHoursRow, type PublicResourceRow, type PublicServiceRow } from "./public-resource";

const resource = (overrides: Partial<PublicResourceRow> = {}): PublicResourceRow => ({
  id: "r1",
  slug: "centro-de-prueba",
  name: "Centro de prueba",
  address: "c/ Riereta, 24",
  postalCode: "08001",
  district: "ciutat-vella",
  lat: 41.3777,
  lng: 2.1687,
  phone: "934 000 000",
  email: null,
  website: null,
  howToGetThere: { es: "Metro L3" },
  notes: null,
  lastReviewedAt: new Date("2026-11-28T10:00:00Z"),
  ...overrides,
});

const service = (overrides: Partial<PublicServiceRow> = {}): PublicServiceRow => ({
  id: "s1",
  resourceId: "r1",
  sortOrder: 0,
  description: null,
  hoursNote: null,
  accessConditions: null,
  requiresAppointment: false,
  appointmentInfo: null,
  womenSpecific: "none",
  womenInfo: null,
  petsPolicy: "unknown",
  typeSlug: "shower",
  typeName: { es: "Duchas" },
  typeIcon: "ShowerHead",
  typeAlwaysVisible: false,
  typeSortOrder: 1,
  ...overrides,
});

const hours: PublicHoursRow[] = [
  { serviceId: "s1", weekday: 2, opens: "09:00", closes: "12:00" },
  { serviceId: "s1", weekday: 1, opens: "15:00", closes: "18:00" },
  { serviceId: "s1", weekday: 1, opens: "09:00", closes: "12:00" },
];

const INTERNAL_KEYS = ["internalNotes", "internal_notes", "contactPerson", "contact_person", "contactEmail", "contact_email", "editToken", "edit_token"];

describe("assemblePublicResources", () => {
  it("never includes an internal field, even if a careless query passed one in", () => {
    const leaky = {
      ...resource(),
      internalNotes: "NOTA INTERNA SECRETA",
      contactPerson: "PERSONA SECRETA",
      contactEmail: "secreto@example.org",
      editToken: "TOKEN-SECRETO-1234567890",
    };
    const [result] = assemblePublicResources([leaky], [service()], hours);
    for (const key of INTERNAL_KEYS) expect(result).not.toHaveProperty(key);
    const text = JSON.stringify(result);
    expect(text).not.toContain("SECRET");
    expect(text).not.toContain("secreto@example.org");
  });

  it("drops a resource that has no service left", () => {
    expect(assemblePublicResources([resource()], [], [])).toEqual([]);
    expect(assemblePublicResources([resource()], [service({ resourceId: "another" })], [])).toEqual([]);
  });

  it("orders services as staff arranged them and hours by day and time", () => {
    const [result] = assemblePublicResources(
      [resource()],
      [service({ id: "s2", sortOrder: 1, typeSlug: "food" }), service({ id: "s1", sortOrder: 0 })],
      hours,
    );
    expect(result.services.map((s) => s.type.slug)).toEqual(["shower", "food"]);
    expect(result.services[0].hours.map((h) => `${h.weekday} ${h.opens}`)).toEqual(["1 09:00", "1 15:00", "2 09:00"]);
    expect(result.services[1].hours).toEqual([]);
  });

  it("sorts resources by name and gives dates as text", () => {
    const result = assemblePublicResources(
      [resource({ id: "r2", name: "Zeta", slug: "zeta" }), resource({ id: "r1", name: "Àmbit" })],
      [service(), service({ id: "s9", resourceId: "r2" })],
      [],
    );
    expect(result.map((r) => r.name)).toEqual(["Àmbit", "Zeta"]);
    expect(result[0].lastReviewedAt).toBe("2026-11-28T10:00:00.000Z");
  });
});
