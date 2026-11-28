import { barcelonaBounds, districts, type DistrictSlug } from "../src/data/districts";
import type { PetsPolicy, WomenSpecific } from "../src/lib/types";
import type { ResourceInputRaw } from "../src/lib/validation/resource";

/**
 * Turns one row of the Jotform export ("BDD Recursos - Guia de carrer.xlsx")
 * into the shape the back office uses. Pure functions, no database access.
 *
 * The export holds free text in Catalan or Spanish. Opening hours cannot be
 * read reliably into days and times, so they are kept as text for staff to
 * structure when they review the entry.
 */

type ServiceRaw = ResourceInputRaw["services"][number];

const DIRECT = "Sí, d'accés directe";
const MAX_TEXT = 2000;

/** Column numbers in the export, by form section. */
type Section = {
  flag: number;
  /** Value of the flag column that means "offered with direct access". */
  yes: string[];
  hours: number;
  appointment?: number;
  appointmentHow?: number;
  women?: number;
  womenInfo?: number;
  pets?: number;
  observations?: number;
  describe: (row: string[]) => string;
  types: (row: string[]) => string[];
};

const list = (value: string) => value.split("\n").map((part) => part.trim()).filter(Boolean).join(", ");

const sections: Section[] = [
  { flag: 12, yes: [DIRECT], hours: 13, appointment: 16, appointmentHow: 17, women: 18, womenInfo: 19, pets: 20, observations: 21, describe: () => "", types: () => ["night-shelter"] },
  { flag: 22, yes: ["Sí"], hours: 23, appointment: 24, appointmentHow: 25, women: 26, womenInfo: 27, pets: 28, observations: 29, describe: () => "", types: () => ["day-rest"] },
  {
    flag: 30, yes: [DIRECT], hours: 33, appointment: 36, appointmentHow: 37, pets: 38, observations: 39,
    describe: (row) => [list(row[32]), list(row[34]), list(row[35])].filter(Boolean).join(". "),
    types: () => ["food"],
  },
  {
    flag: 40, yes: [DIRECT], hours: 43, appointment: 44, appointmentHow: 45, women: 46, womenInfo: 47, pets: 48, observations: 49,
    describe: (row) => list(row[42]),
    types: (row) => {
      const offered = row[42];
      const types: string[] = [];
      if (/Dutxes/i.test(offered)) types.push("shower");
      if (/Rober|Bugader|Perruquer/i.test(offered)) types.push("clothing-laundry");
      return types.length ? types : ["shower"];
    },
  },
  {
    flag: 50, yes: [DIRECT], hours: 55, appointment: 56, appointmentHow: 57, women: 58, womenInfo: 59, pets: 60, observations: 61,
    describe: (row) => [list(row[52]), row[53].trim()].filter(Boolean).join(". "),
    types: () => ["employment"],
  },
  {
    flag: 62, yes: [DIRECT], hours: 65, appointment: 66, appointmentHow: 67, pets: 68, observations: 69,
    describe: (row) => list(row[64]),
    types: (row) => {
      const offered = row[64].split("\n").map((part) => part.trim()).filter(Boolean);
      const types: string[] = [];
      if (offered.some((part) => !/correspond/i.test(part))) types.push("luggage-storage");
      if (offered.some((part) => /correspond/i.test(part))) types.push("mail-documents");
      return types.length ? types : ["luggage-storage"];
    },
  },
  { flag: 70, yes: [DIRECT], hours: 73, appointment: 74, appointmentHow: 75, women: 76, womenInfo: 77, pets: 78, observations: 79, describe: (row) => list(row[72]), types: () => ["advice"] },
  {
    flag: 80, yes: [DIRECT], hours: 82, appointment: 83, appointmentHow: 84, women: 86, womenInfo: 87, pets: 88, observations: 89,
    describe: (row) => (row[85] && row[85] !== "No" ? row[85].replace(/^Si, /, "") : ""),
    types: () => ["addiction"],
  },
  {
    flag: 109, yes: [DIRECT], hours: 118, appointment: 161, observations: 119,
    describe: (row) => (row[160] === "No" ? "No cal targeta sanitària." : row[160] === "Sí" ? "Cal targeta sanitària." : ""),
    types: () => ["health"],
  },
];

const clip = (value: string, max = MAX_TEXT) => value.trim().slice(0, max);

/** The export does not say which language a text is in. Catalan is the usual one. */
function text(value: string): { es: string; ca: string } | undefined {
  const clipped = clip(value);
  return clipped ? { es: clipped, ca: clipped } : undefined;
}

function womenValue(value: string): WomenSpecific {
  if (/espai exclusiu/i.test(value)) return "exclusive";
  if (/separat/i.test(value)) return "separate";
  return "none";
}

function petsValue(value: string): PetsPolicy {
  if (/^Sí/i.test(value)) return "allowed";
  if (/porta/i.test(value)) return "at_door";
  if (/^No/i.test(value)) return "not_allowed";
  return "unknown";
}

const postalToDistrict: Record<string, DistrictSlug> = {
  "08001": "ciutat-vella", "08002": "ciutat-vella", "08003": "ciutat-vella", "08039": "ciutat-vella",
  "08007": "eixample", "08008": "eixample", "08009": "eixample", "08010": "eixample", "08011": "eixample",
  "08013": "eixample", "08015": "eixample", "08036": "eixample", "08037": "eixample",
  "08004": "sants-montjuic", "08014": "sants-montjuic", "08038": "sants-montjuic", "08040": "sants-montjuic",
  "08028": "les-corts", "08029": "les-corts", "08034": "les-corts",
  "08006": "sarria-sant-gervasi", "08017": "sarria-sant-gervasi", "08021": "sarria-sant-gervasi", "08022": "sarria-sant-gervasi",
  "08012": "gracia", "08023": "gracia", "08024": "gracia",
  "08025": "horta-guinardo", "08031": "horta-guinardo", "08032": "horta-guinardo", "08035": "horta-guinardo", "08041": "horta-guinardo",
  "08016": "nou-barris", "08033": "nou-barris", "08042": "nou-barris",
  "08027": "sant-andreu", "08030": "sant-andreu",
  "08005": "sant-marti", "08018": "sant-marti", "08019": "sant-marti", "08020": "sant-marti", "08026": "sant-marti",
};

export function parseCoordinates(value: string): { lat: number; lng: number } | null {
  const match = /(41\.\d+)\s*,\s*(2\.\d+)/.exec(value);
  if (!match) return null;
  const lat = Number(match[1]);
  const lng = Number(match[2]);
  const inside =
    lat >= barcelonaBounds.minLat && lat <= barcelonaBounds.maxLat &&
    lng >= barcelonaBounds.minLng && lng <= barcelonaBounds.maxLng;
  return inside ? { lat, lng } : null;
}

export function findPostalCode(...values: string[]): string | undefined {
  for (const value of values) {
    const match = /\b(0?80\d{2})\b/.exec(value);
    if (match) return match[1].padStart(5, "0");
  }
  return undefined;
}

/** A rough guess: the district whose centre is closest. Staff must confirm it. */
export function nearestDistrict(lat: number, lng: number): DistrictSlug {
  let best = districts[0];
  let bestDistance = Infinity;
  for (const district of districts) {
    const distance = Math.hypot(district.centroid.lat - lat, (district.centroid.lng - lng) * 0.75);
    if (distance < bestDistance) {
      best = district;
      bestDistance = distance;
    }
  }
  return best.slug;
}

/** Excel stores dates as days since 1900. */
export function excelDate(serial: string): Date | null {
  const days = Number(serial);
  return Number.isFinite(days) && days > 0 ? new Date(Math.round((days - 25569) * 86400 * 1000)) : null;
}

function buildService(row: string[], section: Section, type: string): ServiceRaw {
  const get = (index?: number) => (index === undefined ? "" : (row[index] ?? "").trim());
  const appointment = get(section.appointment);
  const hoursText = [get(section.hours), get(section.observations)].filter(Boolean).join("\n");
  return {
    type,
    description: text(section.describe(row)),
    hours: [],
    hoursNote: text(hoursText),
    // "No, but you must speak to an educator first" is a condition, not an appointment.
    accessConditions: /^No, però/i.test(appointment) ? text(appointment) : undefined,
    requiresAppointment: /^Sí/i.test(appointment),
    appointmentInfo: text(get(section.appointmentHow)),
    womenSpecific: womenValue(get(section.women)),
    womenInfo: womenValue(get(section.women)) === "none" ? undefined : text(get(section.womenInfo)),
    petsPolicy: petsValue(get(section.pets)),
  };
}

export type MappedRow = {
  input: ResourceInputRaw;
  submittedAt: Date | null;
  /** Things staff should check, also written into the internal notes. */
  warnings: string[];
};

/** Returns null when the row has no name, no address or no direct-access service. */
export function mapJotformRow(cells: string[]): MappedRow | null {
  const row = Array.from({ length: 172 }, (_, index) => cells[index] ?? "");
  const name = clip(row[2], 200);
  const address = clip(row[3], 200);
  if (!name || !address || /^prova$/i.test(name)) return null;

  const warnings: string[] = [];
  const services: ServiceRaw[] = [];
  const referralOnly: string[] = [];

  if (row[100].trim()) services.push({ type: "social-services", description: text(row[100]), hours: [] });

  for (const section of sections) {
    const flag = row[section.flag].trim();
    if (section.yes.includes(flag)) {
      for (const type of section.types(row)) services.push(buildService(row, section, type));
    } else if (/derivaci/i.test(flag)) {
      referralOnly.push(section.types(row).join("/"));
    }
  }
  if (row[90].trim() && row[92].trim() !== "Sí") {
    services.push({
      type: "other",
      description: text(row[90]),
      hours: [],
      hoursNote: text([row[91].trim(), row[98].trim()].filter(Boolean).join("\n")),
      requiresAppointment: /^Sí/i.test(row[93]),
      appointmentInfo: text(row[94]),
      womenSpecific: womenValue(row[95]),
      petsPolicy: petsValue(row[97]),
    });
  }
  if (services.length === 0) return null;

  const coordinates = parseCoordinates(row[6]) ?? parseCoordinates(row[112]);
  const postalCode = findPostalCode(row[7], row[5], row[3]);

  let district: DistrictSlug;
  if (postalCode && postalToDistrict[postalCode]) {
    district = postalToDistrict[postalCode];
    warnings.push("Distrito deducido del código postal: confirmar.");
  } else if (coordinates) {
    district = nearestDistrict(coordinates.lat, coordinates.lng);
    warnings.push("Distrito deducido de las coordenadas (aproximado): confirmar.");
  } else {
    district = "ciutat-vella";
    warnings.push("Sin código postal ni coordenadas: el distrito es un valor por defecto. Corregir.");
  }
  if (!coordinates) warnings.push("Sin coordenadas: colocar en el mapa.");
  warnings.push("Los horarios están en texto libre: pasarlos a días y horas.");
  if (referralOnly.length) warnings.push(`Servicios con derivación, no incluidos: ${referralOnly.join(", ")}.`);

  const submittedAt = excelDate(row[0]);
  const contactEmail = row[10].trim();
  const validEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contactEmail);
  const how = row[4].trim();

  const internalNotes = [
    `Importado del Excel del formulario (Jotform)${submittedAt ? `, respuesta del ${submittedAt.toISOString().slice(0, 10)}` : ""}.`,
    ...warnings,
    row[11].trim() ? `Otras direcciones: ${row[11].trim()}` : "",
    contactEmail && !validEmail ? `Contacto: ${contactEmail}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  return {
    submittedAt,
    warnings,
    input: {
      name,
      address,
      postalCode,
      district,
      lat: coordinates?.lat,
      lng: coordinates?.lng,
      howToGetThere: how && !/^barcelona$/i.test(how) ? text(clip(how, 500)) : undefined,
      internalNotes: clip(internalNotes),
      contactPerson: clip(row[9], 200) || undefined,
      contactEmail: validEmail ? contactEmail : undefined,
      services: services.slice(0, 20),
    },
  };
}

/** Keeps the most recent response for each organisation. */
export function latestPerOrganisation(rows: string[][]): string[][] {
  const latest = new Map<string, string[]>();
  for (const row of rows) {
    const key = (row[2] ?? "").trim().toLowerCase();
    if (!key) continue;
    const current = latest.get(key);
    if (!current || Number(row[0]) >= Number(current[0])) latest.set(key, row);
  }
  return [...latest.values()];
}
