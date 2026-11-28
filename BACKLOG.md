# BACKLOG

Ideas that are worth doing after the MVP in [TASKS.md](TASKS.md) is finished. Nothing here is committed work. The features the brief lists as out of scope are in [PRD.md](PRD.md) section 7; they are not repeated here.

Add an item as: **title**, why it matters, and where it would go. Move it to PLAN.md and TASKS.md when the team decides to build it.

## Maps

- **Address search in the location picker.** Staff type an address and the pin jumps there; they confirm by dragging it. No API key needed: CartoCiudad (Spanish government geocoder, found the exact street number for 81 of 86 guide addresses) first, Nominatim (OpenStreetMap, at most 1 request per second) as a fallback. Always show the result on the map, because the geocoder can pick a similar street name ("Robador" was matched to "Trobador"). Where: `src/components/admin/LocationPicker.tsx`, a server action that calls the geocoder.
- **District filled in from the pin.** Point-in-polygon against the district outlines, so staff do not choose it by hand and it cannot contradict the position. Where: `src/data/district-outlines.ts` (task 21), the resource form.
- **Print preview on the guide page.** Show the print map on screen before downloading, drawn from the same layers and the same `project()` as the PDF, so the volunteer sees exactly what the person will take away.
- **Aerial photo under the A4 detail map.** Makes the print map look more natural. No outside call when a PDF is built: a script downloads the ICGC orthophoto once (WMS `https://geoserveis.icgc.cat/servei/catalunya/orto-territorial/wms`, layer `ortofoto_color_vigent`, no key, CC BY 4.0, credit "Ortofoto: ICGC") as a grid of JPEG tiles in plain longitude/latitude (EPSG:4326), which lines up exactly with the print map's projection. About 300 tiles of ~800 m for Barcelona plus 1 km at ~2 m per pixel: 15-25 MB, so consider Git LFS. At runtime the 4-9 tiles that cover the map are placed side by side and clipped, as the tile mode in `src/lib/pdf/PrintMap.tsx` already does, with a white veil (40-50%) and the drawn map on top without its own land and park fills. Adds about 0.5 MB per PDF. Drawback: photos print as grey texture in black and white, so markers stand out less and printing uses more toner; offer it as an option first. Effort: about 1.5 to 2 hours. Where: a new `scripts/build-print-orthophoto.ts`, `src/lib/pdf/A4Map.tsx`.

## Data

- **Fix the problems found in the source data.** `REVIEW.md` and `CONSISTENCY.md` (shared with the seed file, not in the repo) list wrong Google Maps links, conflicting hours and services that the 2026 form answers say need a referral. Each seeded resource has its issues in `internalNotes`.
