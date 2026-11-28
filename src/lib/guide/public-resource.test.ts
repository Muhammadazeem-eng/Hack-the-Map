import { describe, expect, it } from "vitest";
import type { LiveResource } from "@/lib/resource-mapping";
import { toPublicResource, type ServiceTypeInfo } from "./public-resource";

const types = new Map<string, ServiceTypeInfo>([
  ["shower", { slug: "shower", name: { es: "Duchas" }, icon: "ShowerHead", alwaysVisible: false }],
  ["food", { slug: "food", name: { es: "Comida" }, icon: "Utensils", alwaysVisible: false }],
]);

function service(typeSlug: string, overrides: Partial<LiveResource["services"][number]> = {}) {
  return {
    id: `service-${typeSlug}`,
    resourceId: "resource-1",
    serviceTypeId: `type-${typeSlug}`,
    typeSlug,
    description: null,
    accessConditions: null,
    requiresAppointment: false,
    appointmentInfo: null,
    womenSpecific: "none" as const,
    womenInfo: null,
    petsPolicy: "unknown" as const,
    hoursNote: null,
    isActive: true,
    sortOrder: 0,
    hours: [
      { id: "h2", serviceId: `service-${typeSlug}`, weekday: 2, opens: "09:00", closes: "12:00" },
      { id: "h1", serviceId: `service-${typeSlug}`, weekday: 1, opens: "09:00", closes: "12:00" },
    ],
    ...overrides,
  };
}

function live(overrides: Partial<LiveResource["resource"]> = {}, services = [service("shower")]): LiveResource {
  return {
    resource: {
      id: "resource-1",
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
      isActive: true,
      lastReviewedAt: new Date("2026-11-28T10:00:00Z"),
      internalNotes: "NOTA INTERNA SECRETA",
      contactPerson: "PERSONA SECRETA",
      contactEmail: "secreto@example.org",
      editToken: "TOKEN-SECRETO-1234567890",
      createdAt: new Date("2026-11-01T10:00:00Z"),
      updatedAt: new Date("2026-11-28T10:00:00Z"),
      ...overrides,
    },
    services,
  };
}

describe("toPublicResource", () => {
  it("never includes an internal field", () => {
    const result = toPublicResource(live(), types);
    expect(result).not.toBeNull();
    for (const key of ["internalNotes", "internal_notes", "contactPerson", "contact_person", "contactEmail", "contact_email", "editToken", "edit_token"]) {
      expect(result).not.toHaveProperty(key);
    }
    const text = JSON.stringify(result);
    expect(text).not.toContain("SECRET");
    expect(text).not.toContain("secreto@example.org");
  });

  it("returns nothing for a deactivated resource", () => {
    expect(toPublicResource(live({ isActive: false }), types)).toBeNull();
  });

  it("leaves out deactivated services", () => {
    const result = toPublicResource(live({}, [service("shower"), service("food", { isActive: false, sortOrder: 1 })]), types);
    expect(result?.services.map((s) => s.type.slug)).toEqual(["shower"]);
  });

  it("returns nothing when every service is deactivated", () => {
    expect(toPublicResource(live({}, [service("shower", { isActive: false })]), types)).toBeNull();
  });

  it("sorts hours by day", () => {
    const result = toPublicResource(live(), types);
    expect(result?.services[0].hours.map((h) => h.weekday)).toEqual([1, 2]);
  });
});
