import { describe, expect, it } from "vitest";
import { resourceInputSchema } from "@/lib/validation/resource";
import {
  inputToResourceColumns,
  inputToServiceRows,
  stripInternalFields,
  UnknownServiceTypeError,
} from "./resource-mapping";

const input = resourceInputSchema.parse({
  name: "Centro de prueba",
  address: "c/ Riereta, 24",
  district: "ciutat-vella",
  internalNotes: "NOTA INTERNA",
  contactPerson: "Persona",
  contactEmail: "persona@example.org",
  services: [
    {
      type: "shower",
      hours: [
        { weekday: 3, opens: "09:00", closes: "12:00" },
        { weekday: 1, opens: "15:00", closes: "18:00" },
        { weekday: 1, opens: "09:00", closes: "12:00" },
      ],
    },
    { type: "food" },
  ],
});

const types = new Map([
  ["shower", "type-shower"],
  ["food", "type-food"],
]);

describe("inputToResourceColumns", () => {
  it("stores missing optional fields as null", () => {
    const columns = inputToResourceColumns(input);
    expect(columns.phone).toBeNull();
    expect(columns.lat).toBeNull();
    expect(columns.internalNotes).toBe("NOTA INTERNA");
  });
});

describe("inputToServiceRows", () => {
  it("keeps the order of services and sorts hours by day and time", () => {
    const rows = inputToServiceRows(input, types);
    expect(rows.map((r) => r.row.serviceTypeId)).toEqual(["type-shower", "type-food"]);
    expect(rows.map((r) => r.row.sortOrder)).toEqual([0, 1]);
    expect(rows[0].hours.map((h) => `${h.weekday} ${h.opens}`)).toEqual(["1 09:00", "1 15:00", "3 09:00"]);
  });

  it("keeps a service inactive when staff had turned it off", () => {
    const rows = inputToServiceRows(input, types, new Map([["type-food", [false]]]));
    expect(rows[0].row.isActive).toBe(true);
    expect(rows[1].row.isActive).toBe(false);
  });

  it("matches the active flag in order when a type appears twice", () => {
    const twoMeals = resourceInputSchema.parse({ ...input, services: [{ type: "food" }, { type: "food" }, { type: "food" }] });
    const rows = inputToServiceRows(twoMeals, types, new Map([["type-food", [true, false]]]));
    expect(rows.map((r) => r.row.isActive)).toEqual([true, false, true]);
  });

  it("removes hours that are repeated exactly", () => {
    const repeated = resourceInputSchema.parse({
      ...input,
      services: [{ type: "food", hours: [{ weekday: 1, opens: "09:00", closes: "10:00" }, { weekday: 1, opens: "09:00", closes: "10:00" }] }],
    });
    expect(inputToServiceRows(repeated, types)[0].hours).toHaveLength(1);
  });

  it("rejects a service type that does not exist", () => {
    expect(() => inputToServiceRows(input, new Map([["shower", "x"]]))).toThrow(UnknownServiceTypeError);
  });
});

describe("stripInternalFields", () => {
  it("removes every internal field and keeps the rest", () => {
    const stripped = stripInternalFields(input);
    expect(stripped.internalNotes).toBeUndefined();
    expect(Object.keys(stripped)).not.toContain("internalNotes");
    expect(Object.keys(stripped)).not.toContain("contactPerson");
    expect(Object.keys(stripped)).not.toContain("contactEmail");
    expect(stripped.contactPerson).toBeUndefined();
    expect(stripped.contactEmail).toBeUndefined();
    expect(stripped.name).toBe("Centro de prueba");
    expect(JSON.stringify(stripped)).not.toContain("NOTA INTERNA");
  });
});
