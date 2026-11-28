# BACKLOG

Ideas that are worth doing after the MVP in [TASKS.md](TASKS.md) is finished. Nothing here is committed work. The features the brief lists as out of scope are in [PRD.md](PRD.md) section 7; they are not repeated here.

Add an item as: **title**, why it matters, and where it would go. Move it to PLAN.md and TASKS.md when the team decides to build it.

## Maps

- **Address search in the location picker.** Staff type an address and the pin jumps there; they confirm by dragging it. No API key needed: CartoCiudad (Spanish government geocoder, found the exact street number for 81 of 86 guide addresses) first, Nominatim (OpenStreetMap, at most 1 request per second) as a fallback. Always show the result on the map, because the geocoder can pick a similar street name ("Robador" was matched to "Trobador"). Where: `src/components/admin/LocationPicker.tsx`, a server action that calls the geocoder.
- **District filled in from the pin.** Point-in-polygon against the district outlines, so staff do not choose it by hand and it cannot contradict the position. Where: `src/data/district-outlines.ts` (task 21), the resource form.
- **Print preview on the guide page.** Show the print map on screen before downloading, drawn from the same layers and the same `project()` as the PDF, so the volunteer sees exactly what the person will take away.
- **Orientation layers on the print map.** Coastline, main roads (Diagonal, Gran Via, Paral·lel, Meridiana, the Rambla) and metro stations near the resources, extracted once from OpenStreetMap or Open Data BCN and stored simplified in the repo. People on the street find places by streets and metro stations, not by district outlines.
- **Ciutat Vella inset on the print map.** About 23 of the 58 seed resources are in Ciutat Vella, so their markers overlap at city scale. Add an enlarged inset when many selected markers fall there.
- **Print map zooms to the selected districts.** Fit the map to the chosen districts or markers instead of always showing the whole city.
- **"You are here" on the print map.** Use the position from the guide map's "show where I am" button (`useMyLocation()` in `src/lib/my-location.ts`) for a marker on the PDF map. Today the position never leaves the browser, so this changes the privacy rules and needs four decisions: (1) offer it as an "include my position" choice, not by default, because at the Arrels open centre the browser's position is the centre, not the person's; (2) send it in a POST body, not the URL, so it does not end up in hosting request logs; (3) round it to about 200 m and keep it out of the PDF cache key, or skip the cache for these PDFs; (4) update `.claude/rules/security.md`, which now says the position is never sent to the server. Where: the download button on the guide page, `src/app/api/guide/pdf/route.ts`, the PDF map.

## Data

- **Fix the problems found in the source data.** `REVIEW.md` and `CONSISTENCY.md` (shared with the seed file, not in the repo) list wrong Google Maps links, conflicting hours and services that the 2026 form answers say need a referral. Each seeded resource has its issues in `internalNotes`.
