import { writeFileSync } from "node:fs";
import type { Landmark } from "../src/lib/pdf/basemap";

/**
 * Finds the positions of a short list of well-known places in OpenStreetMap
 * and writes src/data/print-map/landmarks.json. The printed map shows them
 * with a star and a short name, so a person who cannot read street names can
 * still find their way by places everybody knows. No API key is needed.
 *
 *   npx tsx scripts/build-print-landmarks.ts
 *
 * Data © OpenStreetMap contributors, ODbL.
 */

const OUTPUT = "src/data/print-map/landmarks.json";
const OVERPASS = "https://overpass-api.de/api/interpreter";
const BBOX = "41.31,2.05,41.47,2.23";

/**
 * Short label for the map, roughly where the place is (the same name exists in
 * other towns: "Plaça de Catalunya" is also in Sant Adrià), and its name in
 * OpenStreetMap as a regular expression. The position comes from OpenStreetMap:
 * the match nearest to `near`, within MAX_OFFSET_M.
 */
const MAX_OFFSET_M = 450;
const LANDMARKS: { label: string; near: [number, number]; osmName: string }[] = [
  { label: "Pl. Catalunya", near: [2.17, 41.387], osmName: "^Plaça de Catalunya$" },
  { label: "Pl. Espanya", near: [2.149, 41.375], osmName: "^Plaça d'Espanya$" },
  { label: "Pl. Glòries", near: [2.187, 41.4036], osmName: "^Plaça de les Glòries Catalanes$" },
  { label: "Sagrada Família", near: [2.1744, 41.4036], osmName: "^(Basílica de la )?Sagrada Família$" },
  { label: "Arc de Triomf", near: [2.1806, 41.391], osmName: "^Arc de Triomf$" },
  { label: "Parc de la Ciutadella", near: [2.187, 41.388], osmName: "^Parc de la Ciutadella$" },
  { label: "Estació de Sants", near: [2.14, 41.3792], osmName: "^Barcelona ?[-–] ?Sants$" },
  { label: "Estació de França", near: [2.1834, 41.3843], osmName: "^(Barcelona[- ])?(Estació de )?França$" },
  { label: "Colom", near: [2.1778, 41.3758], osmName: "^Monument a Colom$" },
  { label: "La Boqueria", near: [2.1716, 41.3817], osmName: "Boqueria" },
  { label: "Catedral", near: [2.1762, 41.384], osmName: "^Catedral de (la Santa Creu i )?Santa Eulàlia|^Catedral de Barcelona$" },
  { label: "Hospital Clínic", near: [2.152, 41.3893], osmName: "^Hospital Clínic" },
  { label: "Hospital de Sant Pau", near: [2.1745, 41.413], osmName: "^Hospital de (la Santa Creu i )?Sant Pau" },
  { label: "Camp Nou", near: [2.1228, 41.3809], osmName: "Camp Nou" },
  { label: "Parc Güell", near: [2.1527, 41.4145], osmName: "^Parc Güell$" },
  { label: "Montjuïc", near: [2.1663, 41.3634], osmName: "^Castell de Montjuïc$" },
  { label: "Barceloneta", near: [2.1925, 41.3784], osmName: "^Platja de (la )?Barceloneta$" },
  { label: "Fòrum", near: [2.221, 41.4115], osmName: "^Parc del Fòrum$" },
];

/** Prefer the place itself (a square, park, station building) over shops or bus stops named after it. */
const PREFERRED = ["place", "leisure", "historic", "tourism", "railway", "amenity", "building", "natural", "highway"];
const AVOID = ["shop", "public_transport", "bus", "office"];

type Element = { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> };

async function main() {
  const union = LANDMARKS.map(({ osmName }) => `nwr["name"~"${osmName}"](${BBOX});`).join("");
  let response: Response;
  for (let attempt = 1; ; attempt++) {
    response = await fetch(OVERPASS, {
      method: "POST",
      headers: { "User-Agent": "hack-the-map-print-landmarks-builder", "Content-Type": "application/x-www-form-urlencoded" },
      body: `data=${encodeURIComponent(`[out:json][timeout:120];(${union});out center tags;`)}`,
    });
    if (response.ok) break;
    if (attempt >= 5 || ![429, 502, 503, 504].includes(response.status)) throw new Error(`Overpass: ${response.status}`);
    console.log(`Overpass busy (${response.status}), retrying in ${attempt * 20} s`);
    await new Promise((resolve) => setTimeout(resolve, attempt * 20_000));
  }
  const { elements } = (await response.json()) as { elements: Element[] };

  const landmarks: Landmark[] = [];
  for (const { label, near, osmName } of LANDMARKS) {
    const pattern = new RegExp(osmName);
    const position = (e: Element): [number, number] | null => {
      const lat = e.center?.lat ?? e.lat;
      const lng = e.center?.lon ?? e.lon;
      return lat === undefined || lng === undefined ? null : [lng, lat];
    };
    const offset = (e: Element) => {
      const p = position(e);
      return p ? Math.hypot((p[0] - near[0]) * 83_500, (p[1] - near[1]) * 110_574) : Infinity;
    };
    const candidates = elements
      // Stops and shops named after a place are skipped; a railway station is the place itself.
      .filter((e) => e.tags?.name && pattern.test(e.tags.name) && ("railway" in e.tags || !AVOID.some((key) => e.tags && key in e.tags)))
      .filter((e) => offset(e) <= MAX_OFFSET_M)
      .map((e) => {
        const score = PREFERRED.findIndex((key) => e.tags && key in e.tags);
        return { e, score: (score === -1 ? 99 : score) + (e.type === "node" ? 0.5 : 0) + offset(e) / 1000 };
      })
      .sort((a, b) => a.score - b.score);
    const best = candidates[0]?.e;
    const lat = best?.center?.lat ?? best?.lat;
    const lng = best?.center?.lon ?? best?.lon;
    if (lat === undefined || lng === undefined) {
      console.log(`Not found: ${label}`);
      continue;
    }
    landmarks.push({ label, point: [Math.round(lng * 1e5) / 1e5, Math.round(lat * 1e5) / 1e5] });
  }
  writeFileSync(OUTPUT, `${JSON.stringify(landmarks, null, 1)}\n`);
  console.log(`Wrote ${OUTPUT}: ${landmarks.length} of ${LANDMARKS.length} landmarks.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
