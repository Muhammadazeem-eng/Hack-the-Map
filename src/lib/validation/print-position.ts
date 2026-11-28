import { z } from "zod";
import { barcelonaBounds } from "@/data/districts";

/**
 * The contract between the guide page and the PDF route for "you are here" on
 * the print map.
 *
 * Browser side: the visitor ticks "include my position" and the download is
 * sent as a POST form with the usual filter fields plus `lat` and `lng`,
 * already rounded with roundPrintPosition(). Without the tick, the download
 * stays the plain GET link and sends no position.
 *
 * Server side (src/app/api/guide/pdf/route.tsx): read the form, call
 * parsePrintPosition(), and draw the marker when it returns a position. A PDF
 * with a position is built outside the cache, so the server never keeps a
 * record of where someone was. It is never logged or stored.
 */
export type PrintPosition = { lat: number; lng: number };

/** Form field names, shared by the download form and the route. */
export const PRINT_POSITION_FIELDS = { lat: "lat", lng: "lng" } as const;

/**
 * Three decimals: about 110 m north to south and 80 m east to west in Barcelona.
 * Enough for a city-scale print map, not enough to pinpoint a person.
 */
const DECIMALS = 3;

export function roundPrintPosition(position: PrintPosition): PrintPosition {
  const factor = 10 ** DECIMALS;
  return { lat: Math.round(position.lat * factor) / factor, lng: Math.round(position.lng * factor) / factor };
}

const coordinate = (min: number, max: number) => z.coerce.number().finite().min(min).max(max);

export const printPositionSchema = z.object({
  [PRINT_POSITION_FIELDS.lat]: coordinate(barcelonaBounds.minLat, barcelonaBounds.maxLat),
  [PRINT_POSITION_FIELDS.lng]: coordinate(barcelonaBounds.minLng, barcelonaBounds.maxLng),
});

/**
 * Reads the position from the request's form fields. Returns null when it is
 * missing, malformed or outside Barcelona: the PDF is then built as usual,
 * without a marker and without an error. Rounds again, whatever the client sent.
 */
export function parsePrintPosition(fields: Record<string, unknown>): PrintPosition | null {
  const lat = fields[PRINT_POSITION_FIELDS.lat];
  const lng = fields[PRINT_POSITION_FIELDS.lng];
  // z.coerce turns an empty field into 0, so treat empty as missing first.
  if (lat === undefined || lng === undefined || lat === "" || lng === "") return null;
  const result = printPositionSchema.safeParse({ lat, lng });
  return result.success ? roundPrintPosition(result.data) : null;
}
