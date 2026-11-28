import { describe, expect, it } from "vitest";
import { resourceInputSchema } from "./resource";

const valid = {
  name: "Centro de prueba",
  address: "c/ Riereta, 24",
  district: "ciutat-vella",
  lat: 41.3777,
  lng: 2.1687,
  services: [
    {
      type: "shower",
      hours: [{ weekday: 1, opens: "09:00", closes: "12:00" }],
      accessConditions: { es: "Sin cita" },
    },
  ],
};

describe("resourceInputSchema", () => {
  it("accepts a valid resource and fills defaults", () => {
    const result = resourceInputSchema.parse(valid);
    expect(result.services[0].petsPolicy).toBe("unknown");
    expect(result.services[0].womenSpecific).toBe("none");
    expect(result.services[0].requiresAppointment).toBe(false);
  });

  it("rejects a missing name", () => {
    const result = resourceInputSchema.safeParse({ ...valid, name: "  " });
    expect(result.success).toBe(false);
  });

  it("rejects a resource with no services", () => {
    const result = resourceInputSchema.safeParse({ ...valid, services: [] });
    expect(result.success).toBe(false);
  });

  it("rejects a service with no type", () => {
    const result = resourceInputSchema.safeParse({
      ...valid,
      services: [{ ...valid.services[0], type: "" }],
    });
    expect(result.success).toBe(false);
  });

  it("rejects a closing time before the opening time", () => {
    const result = resourceInputSchema.safeParse({
      ...valid,
      services: [
        { ...valid.services[0], hours: [{ weekday: 1, opens: "12:00", closes: "09:00" }] },
      ],
    });
    expect(result.success).toBe(false);
  });

  it("rejects an unknown district", () => {
    const result = resourceInputSchema.safeParse({ ...valid, district: "madrid" });
    expect(result.success).toBe(false);
  });

  it("rejects coordinates outside Barcelona", () => {
    const result = resourceInputSchema.safeParse({ ...valid, lat: 40.4, lng: -3.7 });
    expect(result.success).toBe(false);
  });

  it("treats empty optional fields from a form as not given", () => {
    const result = resourceInputSchema.parse({
      ...valid,
      phone: "",
      email: "",
      website: "",
      notes: { es: "" },
    });
    expect(result.phone).toBeUndefined();
    expect(result.email).toBeUndefined();
    expect(result.website).toBeUndefined();
    expect(result.notes).toBeUndefined();
  });
});
