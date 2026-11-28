import { describe, expect, it } from "vitest";
import { resourceInputSchema } from "../src/lib/validation/resource";
import { excelDate, findPostalCode, latestPerOrganisation, mapJotformRow, nearestDistrict, parseCoordinates } from "./jotform-mapping";

function row(values: Record<number, string>): string[] {
  const cells = Array.from({ length: 172 }, () => "");
  for (const [index, value] of Object.entries(values)) cells[Number(index)] = value;
  return cells;
}

const base = { 0: "46073.7", 2: "Entitat de prova real", 3: "Lluna 3, baixos 08001", 6: "41.380873, 2.166309" };

describe("mapJotformRow", () => {
  it("maps a direct-access shower service with its free-text hours", () => {
    const mapped = mapJotformRow(row({ ...base, 40: "Sí, d'accés directe", 42: "Dutxes\nRober", 43: "Dilluns a divendres de 14 a 20", 44: "No", 46: "Si, és una entitat d’atenció a les dones i ofereixen un espai exclusiu", 48: "No, però l'animal s'ha de quedar a la porta" }));
    expect(mapped).not.toBeNull();
    const input = resourceInputSchema.parse(mapped?.input);
    expect(input.services.map((s) => s.type)).toEqual(["shower", "clothing-laundry"]);
    expect(input.services[0].hours).toEqual([]);
    expect(input.services[0].hoursNote?.es).toBe("Dilluns a divendres de 14 a 20");
    expect(input.services[0].womenSpecific).toBe("exclusive");
    expect(input.services[0].petsPolicy).toBe("at_door");
    expect(input.district).toBe("ciutat-vella");
    expect(input.postalCode).toBe("08001");
    expect(input.lat).toBeCloseTo(41.380873);
  });

  it("leaves out services that need a referral and says so in the internal notes", () => {
    const mapped = mapJotformRow(row({ ...base, 30: "Sí, però cal derivació", 22: "Sí", 23: "24H" }));
    expect(mapped?.input.services.map((s) => s.type)).toEqual(["day-rest"]);
    expect(mapped?.input.internalNotes).toContain("Servicios con derivación, no incluidos: food");
  });

  it("skips a row with no direct-access service", () => {
    expect(mapJotformRow(row({ ...base, 30: "Sí, però cal derivació" }))).toBeNull();
  });

  it("skips test rows and rows without an address", () => {
    expect(mapJotformRow(row({ ...base, 2: "Prova", 22: "Sí" }))).toBeNull();
    expect(mapJotformRow(row({ ...base, 3: "", 22: "Sí" }))).toBeNull();
  });

  it("keeps contact details in internal fields only", () => {
    const mapped = mapJotformRow(row({ ...base, 22: "Sí", 9: "Persona", 10: "persona@example.org" }));
    expect(mapped?.input.contactPerson).toBe("Persona");
    expect(mapped?.input.contactEmail).toBe("persona@example.org");
    expect(mapped?.input.email).toBeUndefined();
    expect(mapped?.input.phone).toBeUndefined();
  });

  it("marks SIS, SAIER and CUESB as Social Services", () => {
    const mapped = mapJotformRow(row({ ...base, 100: "Servei d'Inserció Social (SIS)" }));
    expect(mapped?.input.services.map((s) => s.type)).toEqual(["social-services"]);
  });
});

describe("helpers", () => {
  it("reads coordinates only when they are inside Barcelona", () => {
    expect(parseCoordinates("41.3991, 2.2014")).toEqual({ lat: 41.3991, lng: 2.2014 });
    expect(parseCoordinates("Barcelona")).toBeNull();
    expect(parseCoordinates("41.9991, 2.2014")).toBeNull();
  });

  it("finds a postal code written with or without the leading zero", () => {
    expect(findPostalCode("8001")).toBe("08001");
    expect(findPostalCode("", "c/ Lluna 3, 08001 Barcelona")).toBe("08001");
    expect(findPostalCode("Barcelona")).toBeUndefined();
  });

  it("guesses the nearest district from coordinates", () => {
    expect(nearestDistrict(41.3803, 2.1774)).toBe("ciutat-vella");
    expect(nearestDistrict(41.4416, 2.1774)).toBe("nou-barris");
  });

  it("converts Excel dates", () => {
    expect(excelDate("44638.5")?.toISOString().slice(0, 10)).toBe("2022-03-18");
    expect(excelDate("")).toBeNull();
  });

  it("keeps the latest response per organisation", () => {
    const rows = [row({ 0: "1", 2: "A", 3: "old" }), row({ 0: "5", 2: "a ", 3: "new" }), row({ 0: "2", 2: "B", 3: "b" })];
    expect(latestPerOrganisation(rows).map((r) => r[3]).sort()).toEqual(["b", "new"]);
  });
});
