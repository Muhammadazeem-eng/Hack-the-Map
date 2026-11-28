# PRD: Arrels street guide (Hack the Map)

Source: the Arrels Fundació challenge brief (13 pages; `EN Hack-the-Map_Arrels-Challenge_Street-Guide_EN.pdf`, Spanish version `HTM_Guia_Completa_Impresion_con_jornada_1.pdf`), the current Jotform collection form (https://form.jotform.com/213323119446349), the current digital guide (https://www.arrelsfundacio.org/es/guia-practica/), the printed guide 2026 (`Guia de carrer_br.pdf`), and the interview answers recorded in section 2. The source files are shared within the team and are not in the repository.

## 1. What we are building and why

Arrels Fundació publishes *Sobrevivir en la calle en Barcelona*, a guide to direct-access resources for people sleeping rough: places anyone can use without a referral from a social worker. Today the guide is maintained by hand across Jotform, Excel, Word and WordPress. That is slow, duplicates work, lets print and web disagree, and leaves the printed guide out of date for most of the year.

We are building one web application where information is entered once, validated by Arrels, and then feeds both a public digital guide and automatically generated printable guides.

Wrong information can send a person across the city for nothing. The rule that shapes every design decision: **nothing becomes public until an Arrels staff member validates it, and automation never replaces that step.**

### Development goals

Arrels is an NGO without developers. Every technical choice is judged by what it costs them to keep the guide running.

- **Low maintenance.** Few dependencies, each widely used and stable, so updates are rare and safe. Prefer what Next.js, Postgres and the browser already provide over a new package. Staff do all routine work in the back office; no routine task needs a developer.
- **No running costs.** Free tiers and open data only. No service that needs an API key, a billing account or usage-based pricing, such as the Google Maps API, Mapbox or a paid geocoder. Plain links to Google Maps on a resource sheet are fine, because they cost nothing. Maps use OpenStreetMap; the PDF map is drawn from OpenStreetMap data and the district outlines stored in the repository, so making a PDF calls no outside service.
- **Known limit.** The on-screen map loads tiles from `tile.openstreetmap.org`. It is free, but under a fair-use policy: attribution is required (it is shown), there is no service guarantee, and heavy traffic can be blocked. A guide of this size stays well within it. If it ever becomes a problem, switch to another free OpenStreetMap-based tile provider; the tile URL is the only change.

### Background

- Arrels has supported people in Barcelona who live, or have lived, on the street since 1987. It has published the guide for 7 years.
- The latest edition lists 40 public and private resources offering 76 basic services. In 2025 Arrels used it to advise 1,101 people sleeping rough.
- Today there are two formats. The print edition is a map of Barcelona with the essential resources, in Spanish, printed once a year, and it goes out of date within months. The WordPress site has more resources and detail, in Catalan and Spanish, but no map, no filters, no download and no open data.
- The current update process is manual:
  1. Volunteers or staff phone each resource and enter the answers into a Jotform form, which produces an Excel file. The form is also emailed to organisations.
  2. Two Arrels professionals review the Excel file and call organisations again when something is contradictory, missing or changed.
  3. They group the information into thematic blocks and decide what goes in print and what only goes online.
  4. They copy it by hand into Word, send it for layout and print it.
  5. They type it by hand into WordPress.
- Google and the organisations' own websites are no substitute: they do not say which services are direct-access or what the access conditions are.

### Users

| User | Needs |
| --- | --- |
| People living on the street | Useful, plain, current information. Many have no phone, data or digital skills, and may not read Catalan or Spanish. |
| Arrels staff and volunteers, other organisations | Advise people face to face; hand them a printed guide tailored to their needs. |
| General public | Find out where to send someone who needs help. |
| Organisations listed in the guide | Send and correct their own information. |
| Arrels staff who maintain the guide | Collect, review, validate, organise and publish with little effort. |

## 2. Decisions from the interview

| Topic | Decision |
| --- | --- |
| Build time | 3 to 4 hours, and the full MVP flow must work. Every choice below favours the simplest thing that satisfies the brief. |
| Languages | Spanish, Catalan and English for the public guide and the PDF. Spanish is the source language and the fallback. The back office is in Spanish only. |
| Staff sign-in | Email and password, accounts stored in our database. No public sign-up. |
| Seed data | `npm run db:seed` publishes 24 real resources from `src/db/seed-data.ts`, taken from the current public guide. A larger shared draft, `seed-data/arrels-seed-resources.json` (58 resources, 160 services, scraped from the website and completed with the print guide 2026 and the 2026 Jotform answers), is kept out of git; its format is `src/db/seed-file.ts`. When that file is present, `npm run db:seed` loads it instead of the built-in 24, and deactivates the 12 built-in resources that the file lists under other names. All of it is demo data and must be validated by Arrels before real use. |
| Brand | Maroon `#8A2003`, cardboard tone, logo in black and white. Brand fonts (Stag Sans, Stag, Tw Cen MT) are commercial and we hold no licence files, so we use Atkinson Hyperlegible and keep the font swappable. |
| Stack | Next.js 16 (App Router), TypeScript, Tailwind CSS 4, Neon Postgres. |

Open items that do not block the build:

- The Jotform Excel export arrived during the build. `npm run db:import-excel` loads it into the review queue as pending entries; nothing from it is public until staff validate each one. The file holds personal data and must stay outside the repository.

## 3. Scope

The work is split into three phases that match the three blocks of the brief, after a short foundation phase.

### Phase 0: Foundation

Database schema, staff authentication, design tokens, translations, seed data.

### Phase 1: Back office (information management)

| ID | Requirement |
| --- | --- |
| B1 | A centralised Postgres database stores every resource and service. |
| B2 | Staff can create, view and edit resource records. |
| B3 | One resource offers several services. Each service has its own opening hours and access conditions. |
| B4 | Internal-use fields are stored separately from public fields and never reach a public page, the PDF or a public API response. |
| B5 | Resources and services can be deactivated and reactivated without deleting anything. |
| B6 | Staff enter and edit information directly in the back office. |
| B7 | Organisations submit or update their information through a form at a shareable URL that is not linked from the public guide. |
| B8 | Submissions from both channels appear in the same review queue. |
| B9 | An entry can be saved as a draft or marked as pending review. |
| B10 | Staff can review and edit an entry before validating it. |
| B11 | Only entries validated by staff are public. |
| B12 | A pending change never replaces information that is already published. The published version stays live until the change is validated. |
| B13 | Only signed-in staff can open the back office or run any action that changes data. |

### Phase 2: Digital guide (front office)

| ID | Requirement |
| --- | --- |
| F1 | An interactive map of Barcelona shows every published, active resource. |
| F2 | Selecting a marker shows that resource's information without leaving the map. |
| F3 | The same resources are available as a list. |
| F4 | Filters by service type; several can be selected. Districts set a position instead of filtering: selecting one or more districts makes the centre of one district, or the mean of several centres, the "you are here" point on the map and the PDF, and every place stays listed. **Deliberate deviation from the brief**, which asks to filter by district: a position says more about where someone is than a district boundary, and it works together with "show where I am" and a point set on the map. With a starting point, the guide is ordered nearest first and places beyond the chosen distance are left out; Social Services stay. |
| F5 | Resources in the Social Services block stay visible whatever filters are selected. |
| F6 | Each resource has an information sheet: name, address and map location, contact details, services offered, opening days and hours for each service, access conditions and notes, a Google Maps link, information on services adapted for women, and whether pets are allowed. |
| F7 | A download button on the guide produces the complete guide or the current filtered selection, without visiting the back office. |
| F8 | Viewing and downloading need no registration. |
| F9 | The guide runs at its own URL and can be embedded in or linked from the Arrels WordPress site. |

### Phase 3: Print guide generation

| ID | Requirement |
| --- | --- |
| P1 | Generate and download a PDF of the complete guide. |
| P2 | Generate a personalised PDF from the filters selected in the digital guide. |
| P3 | Each resource in the PDF shows how to find it, its services, opening hours and access conditions. |
| P4 | The PDF contains a clear, legible map of the selected resources. |
| P5 | The PDF always contains the Social Services block. |
| P6 | The PDF shows the date it was generated. |
| P7 | The PDF is built from the information published at that moment, with no manual step. |
| P8 | The PDF stays legible when printed in black and white. |

### Cross-cutting requirements

| ID | Requirement |
| --- | --- |
| X1 | Works on phones, tablets and computers, designed for a 375px screen first. |
| X2 | Plain language, clear icons with text labels, body text at least 16px, text contrast at least 4.5:1. |
| X3 | No information is carried by colour alone. Status, service type and map markers also use text, icons or numbers. |
| X4 | Every control is usable with a keyboard and has a visible focus ring. Touch targets are at least 44 by 44px. |
| X5 | Arrels maroon, cardboard tone, logo and the slogan #nadiedurmiendoenlacalle. |
| X6 | No personal data is collected from people who consult the guide: no accounts, no analytics cookies, no tracking. |
| X7 | Meets the development goals in section 1: low maintenance and no running costs. Data is easy to export, and documentation lets others continue the project. |

## 4. How it works

### Publishing model

Requirements B9 to B12 are met with two layers of data.

- **Live tables** (`resources`, `services`, `service_hours`) hold only validated information. The public guide and the PDF read these tables and nothing else.
- **Revisions** (`revisions`) hold proposed content as a JSON snapshot of a whole resource and its services. A revision has a source (`staff` or `external`) and a status.

```
draft ──► pending ──► published      (staff validate; live tables are rewritten)
              └─────► rejected       (staff reject with a note)
```

Only `publishRevision()` writes resource content into the live tables. It runs in one transaction, creates the resource row on first publish, replaces the services and hours, and sets `last_reviewed_at`. The Server Action that calls it then calls `refreshGuide()` (`src/lib/guide/cache.ts`) to refresh the public cache; the two are separate so scripts such as the seed and the Excel import can publish without Next.js. Published revisions are kept, which gives a version history for free.

Activating or deactivating a resource or service is a flag on the live row. It is not a content change, so staff can do it directly.

### External form

- `/{locale}/submit` creates a revision for a new resource.
- `/{locale}/submit/{token}` opens the form pre-filled with the published data of one resource, using that resource's secret `edit_token`. Staff copy this link from the back office and send it to the organisation.
- Both pages are marked `noindex` and are not linked from the guide. Every submission becomes a `pending` revision. Nothing an outside party sends can reach the public guide without validation.

### Filters and the Social Services rule

Filter state lives in the URL, for example `/es?types=shower,luggage-storage&districts=ciutat-vella,sant-marti&view=list`. That makes any selection shareable as a link and lets the PDF route accept the same parameters.

`getGuide(filters)` returns two lists: `socialServices` (every published resource with a service whose type has `always_visible = true`) and `matches` (the other resources that fit the service types). A resource is never in both. `numberGuide()` gives them one shared numbering, Social Services first, which the list, the map and the PDF all use. The filtering itself is the pure function `filterGuide()` in `src/lib/guide/filters.ts`.

Districts do not filter (see F4). `districtCentre()` in the same file turns the selected districts into one point, and the guide page makes it the "you are here" position (`src/lib/my-location.ts`), which the download sends to the PDF route like any other position. The most recent choice wins: a district selection, "show where I am", or a point set on the map. A district centre is sent with every download, because it reveals nothing beyond the districts already in the address; a device or hand-set point only when the visitor ticks "include my position".

**Nearest first, within a distance.** With a starting point, `arrangeNearby()` in `src/lib/guide/nearby.ts` orders the guide by distance from it, leaves out places beyond the chosen distance (1, 2 or 5 km, or any; 2 km by default, about 25 minutes on foot), and renumbers. Social Services are always kept, nearest first, however far. Each card shows its distance. Because the position stays in the browser, the list (`NearbyList`) and the map apply this in the browser; the PDF route applies the same function to the position and the `radius` field it receives, so the numbers match on all three. Without a starting point, the order stays open places first.

Filters are plain links, not buttons with JavaScript, so they work on weak phones, can be shared and need no client code.

### Print map

**The printed map is drawn from stored data** (`src/lib/pdf/DistrictMap.tsx`), so it needs no network and stays sharp at any print size, including the large sheet, where it is drawn at twice its A4 size. Setting `PRINT_MAP=tiles` switches to a street map made of OpenStreetMap tiles fetched by the server (`src/lib/pdf/tiles.ts`); if a tile cannot be fetched, the stored map is used. The stored map is legible in black and white and does not depend on a map tile service. It is drawn as vectors from data stored in the repository: sea, parks, streets (more detail when zoomed in), metro lines and stations, neighbouring towns, and Barcelona's ten districts, with numbered markers on top. The numbers match the numbered resource entries that follow. Metro stations near the places are named with their lines, so nothing depends on colour. The background comes from OpenStreetMap through `scripts/build-print-basemap.ts` (run again to refresh it); the map prints the required credits for OpenStreetMap (ODbL) and the city's district boundaries (CC BY 4.0).

The PDF comes in two layouts:

- **The full guide is one large sheet printed on both sides**, like the map Arrels prints today (about 76 by 60 cm, set in `src/lib/pdf/sheet-layout.ts`). One side has the whole list in seven columns with a cover panel; the other side is the map, with the old town shown again, enlarged, in the emptiest corner. The text size is the largest that fits, from 11pt down to 5.5pt; if the list cannot fit even then, it continues on a third page and nothing is dropped. Built in `src/lib/pdf/sheet.tsx`.
- **A filtered selection is an A4 booklet**, which an office printer can handle. The full guide is also available this way with `?layout=a4`.

Columns are made by laying the list out as pages one column wide and placing those pages side by side with `pdf-lib`, because the PDF library cannot flow text between columns.

Details of the PDF as built:

- The map zooms to the selected resources, never closer than about 3 km, so a personalised guide shows the right part of the city. Markers that would overlap are moved apart, with a thin line back to the true position.
- Social Services are filled squares and other resources open circles, the same as on the screen.
- District outlines come from the Ajuntament de Barcelona's open data (CC BY 4.0), simplified, in `src/data/district-outlines.ts`.
- Opening hours are grouped ("Lunes a viernes: 9:00 a 12:00 y 15:30 a 18:30") to save paper.
- The footer of every page shows the generation date, the address of the live guide and the page number.
- Every page shows "Página X de Y". The page number must be positioned from the top of the page and have no fixed height: `@react-pdf/renderer` 4.9 crashes on long documents when it is anchored to the bottom, and draws nothing when it has a height. `src/lib/pdf/page-number.test.tsx` guards this.
- The font is Atkinson Hyperlegible, shipped in `public/fonts/`.

## 5. Technology

| Concern | Choice | Reason |
| --- | --- | --- |
| Database access | Drizzle ORM with `pg` (node-postgres) and `attachDatabasePool` from `@vercel/functions` | Neon's recommended driver for Vercel. Supports the transaction that publishing needs. The app uses the pooled `DATABASE_URL`; `drizzle-kit` uses `DATABASE_URL_UNPOOLED`. Already wired in `src/db/index.ts`. |
| Validation | Zod | One schema shared by the back office form, the external form and `publishRevision()`. |
| Authentication | `bcryptjs` for password hashes, `jose` for a signed session cookie | Small, no outside service, no cost. |
| Map | Leaflet with `react-leaflet` and OpenStreetMap tiles | Free and open source. |
| PDF | `@react-pdf/renderer` in a route handler | Real PDF download generated on the server from live data. |
| Icons | `lucide-react` | SVG icons, never emoji. |
| Translations | JSON dictionaries in `src/i18n/` and a `[locale]` route segment | No library to learn in a short build. |
| Tests | Vitest for pure functions | Fast to set up. |
| Hosting | Vercel free tier and Neon free tier | No launch cost for a guide of this size. |

## 6. Files and interfaces

### Routes

| Path | File | Purpose |
| --- | --- | --- |
| `/` | `src/proxy.ts` | Redirects to `/es`. |
| `/{locale}` | `src/app/(public)/[locale]/page.tsx` | Guide: filters, map, list, download button. |
| `/{locale}/resource/{slug}` | `src/app/(public)/[locale]/resource/[slug]/page.tsx` | Resource information sheet. |
| `/{locale}/submit` | `src/app/(public)/[locale]/submit/page.tsx` | External form, blank. |
| `/{locale}/submit/{token}` | `src/app/(public)/[locale]/submit/[token]/page.tsx` | External form, pre-filled from one resource's secret link. |
| `/api/guide/pdf` | `src/app/api/guide/pdf/route.ts` | PDF download. Accepts `locale`, `types`, `districts`. |
| `/admin/login` | `src/app/(admin)/admin/login/page.tsx` | Staff sign-in. |
| `/admin` | `src/app/(admin)/admin/(protected)/page.tsx` | Review queue and counts. |
| `/admin/resources` | `src/app/(admin)/admin/(protected)/resources/page.tsx` | All resources with status and active flag. |
| `/admin/resources/new`, `/admin/resources/{id}` | `src/app/(admin)/admin/(protected)/resources/[id]/page.tsx` | Create and edit. |
| `/admin/revisions/{id}` | `src/app/(admin)/admin/(protected)/revisions/[id]/page.tsx` | Review one revision: compare, edit, validate or reject. |

### Database (`src/db/schema.ts`)

| Table | Key columns |
| --- | --- |
| `staff_users` | `id`, `email` (unique), `name`, `password_hash` |
| `service_types` | `id`, `slug`, `name` (i18n), `icon`, `always_visible`, `sort_order` |
| `resources` | `id`, `slug`, `name`, `address`, `postal_code`, `district`, `lat`, `lng`, `phone`, `email`, `website`, `how_to_get_there` (i18n), `notes` (i18n), `is_active`, `edit_token`, `last_reviewed_at`; internal only: `internal_notes`, `contact_person`, `contact_email` |
| `services` | `id`, `resource_id`, `service_type_id`, `description` (i18n), `access_conditions` (i18n), `requires_appointment`, `appointment_info` (i18n), `women_specific` (`none`, `exclusive`, `separate`), `women_info` (i18n), `pets_policy` (`allowed`, `at_door`, `not_allowed`, `unknown`), `hours_note` (i18n), `is_active`, `sort_order` |
| `service_hours` | `id`, `service_id`, `weekday` (1 to 7), `opens`, `closes` |
| `revisions` | `id`, `resource_id` (null for a new resource), `source`, `status`, `payload` (JSON), `submitter_name`, `submitter_email`, `submitter_note`, `review_note`, `created_by`, `reviewed_by`, `created_at`, `reviewed_at` |

An i18n column is JSON of the form `{ "es": "...", "ca": "...", "en": "..." }`. Only `es` is required.

### Modules

```ts
// src/lib/validation/resource.ts
export const resourceInputSchema: z.ZodType<ResourceInput>;
export type ResourceInput = { /* resource fields plus services[] with hours[] */ };

// src/lib/revisions.ts            (staff only, except saveRevision with source "external")
saveRevision(input: ResourceInput, opts: {
  status: "draft" | "pending"; source: "staff" | "external";
  resourceId?: string; revisionId?: string; staffId?: string;
  submitter?: { name: string; email: string };
}): Promise<{ id: string }>;
publishRevision(revisionId: string, staffId: string): Promise<{ resourceId: string }>;
rejectRevision(revisionId: string, staffId: string, note: string): Promise<void>;
setResourceActive(resourceId: string, active: boolean): Promise<void>;
setServiceActive(serviceId: string, active: boolean): Promise<void>;

// src/lib/guide/filters.ts
export type GuideFilters = { types: string[]; districts: string[] };
parseFilters(params: Record<string, string | string[] | undefined>): GuideFilters;
filtersToQuery(filters: GuideFilters): string;

// src/lib/guide/queries.ts        (the only module public pages and the PDF may read data from)
getGuide(filters: GuideFilters): Promise<{ matches: PublicResource[]; socialServices: PublicResource[] }>;
getPublicResource(slug: string): Promise<PublicResource | null>;
getServiceTypes(): Promise<ServiceType[]>;

// src/lib/auth.ts
signIn(email: string, password: string): Promise<boolean>;
signOut(): Promise<void>;
getSession(): Promise<{ staffId: string; name: string } | null>;
requireStaff(): Promise<{ staffId: string; name: string }>;   // redirects to /admin/login

// src/lib/i18n.ts
export const locales = ["es", "ca", "en"] as const;
getDictionary(locale: Locale): Promise<Dictionary>;
pick(text: I18nText | null, locale: Locale): string;          // falls back to Spanish
```

`PublicResource` is a type with no internal field in it. Because public pages can only import from `src/lib/guide/queries.ts`, an internal field cannot leak by accident.

## 7. Out of scope for the MVP

The brief lists these as additional features. The data model leaves room for each, and none is built now.

- Alerts and reminders for resources that need review. (`last_reviewed_at` is stored and shown.)
- A screen for browsing version history. (Published revisions are kept.)
- Automatic flags for incomplete fields, inconsistencies and duplicates.
- Statistics, and export to Excel or CSV.
- Search by name or keyword.
- Filters for services adapted for women and for pets. (Both are stored and shown on the sheet.)
- Open or closed status at the time of consultation. (Hours are stored in structured form so this can be added.)
- Directions from a given location. (The sheet links to Google Maps.)
- Offline use.
- A choice of print formats, short and extended versions, selection of individual resources, and a QR code.
- Machine translation. Staff type translations by hand; anything missing falls back to Spanish. If it is added later, translations of critical fields (hours, conditions, requirements) must be reviewed before they are published.
- Editing the list of service types or districts in the back office. Both are seeded.
- Staff account management screens. The first account is created by the seed script.
- The form for organisations has Spanish labels only. The page around it is translated.

## 8. Acceptance criteria

**Phase 1**

1. Opening any `/admin` page without a session redirects to `/admin/login`. A wrong password shows an error and creates no session.
2. Staff can create a resource with two services, each with different opening hours and access conditions, and save it as a draft.
3. A draft or pending resource does not appear on the public guide, on its sheet URL, or in the PDF.
4. After "Validate and publish", the resource appears on the public guide without a redeploy.
5. Editing a published resource and saving as pending leaves the public sheet unchanged. After validation, the public sheet shows the new content.
6. A submission from `/es/submit` appears in the review queue marked as external. A submission from a token link opens pre-filled and appears as a change to that resource.
7. Text typed into "internal notes" appears nowhere in the HTML of any public page or in the PDF.
8. Deactivating a resource removes it from the guide and the PDF. Reactivating brings it back with all its data.

**Phase 2**

9. The map shows one numbered marker per published resource. Selecting a marker shows the resource name, its services and a link to the sheet.
10. The list view shows the same resources as the map.
11. Selecting "Showers" with "Ciutat Vella" and "Sant Martí" shows every resource with a shower service, in any district, plus the Social Services block. The "you are here" marker sits midway between the two district centres, and the PDF shows it too.
12. With any combination of filters, every Social Services resource is still shown.
13. The sheet shows all nine items listed in F6. Opening hours are shown per service.
14. The guide works at 375px width with no horizontal scrolling. Every control is reachable by keyboard with a visible focus ring.
15. Switching language changes the interface and any translated content. Untranslated content appears in Spanish.
16. The guide page loads inside an `<iframe>` on arrelsfundacio.org and on any site listed in `EMBED_ALLOWED_ORIGINS`. Other sites, and every `/admin` page, are refused.

**Phase 3**

17. The download button with no filters returns a PDF of every published resource.
18. With filters applied, the PDF contains the same resources as the screen, plus the Social Services block.
19. The PDF has a map with numbered markers that match the numbered entries, and it shows the generation date.
20. Printed in greyscale, every piece of information in the PDF is still readable.
21. After a change is validated, the next PDF contains it.

## 9. End-to-end verification

Run this before the demo, on the deployed site, starting from a seeded database.

1. Open `/es/submit` in a private window. Submit a new resource named "Recurso de prueba" in Ciutat Vella with a shower service open Monday to Friday, 9:00 to 12:00. Type "NOTA INTERNA 123" in the notes for Arrels field.
2. Open `/es`. Confirm "Recurso de prueba" is not shown.
3. Sign in at `/admin/login`. Confirm the submission is in the review queue, marked as external.
4. Open it, set its position on the map, change the closing time to 13:00, and choose "Validate and publish".
5. Open `/es`. Confirm the resource has a marker on the map and a row in the list.
6. Open its sheet. Confirm the hours read 9:00 to 13:00 and that "NOTA INTERNA 123" is not on the page or in the page source.
7. On the guide, select the "Showers" filter and the "Ciutat Vella" district. Confirm the resource is shown, resources without showers are hidden, the Social Services block is still shown, and the map shows "Estás aquí" at the centre of Ciutat Vella.
8. Press the download button. Confirm the PDF contains the resource, a map with numbered markers, the Social Services block and today's date, and does not contain "NOTA INTERNA 123".
9. In the back office, edit the resource, change the phone number, and save as pending. Confirm the public sheet still shows the old number. Validate the change and confirm the sheet shows the new number.
10. Deactivate the resource. Confirm it is gone from the guide and from a new PDF.

The build is done when all ten steps pass, `npm run lint`, `npm run test` and `npm run build` succeed, and every criterion in section 8 is met.

## 10. After the hackathon

What the brief asks us to tell Arrels. The jury values connecting all three blocks, even with few resources, and an answer on how the solution evolves, what it costs to launch and what it takes to maintain.

- **Cost to launch.** Vercel and Neon free tiers are enough for this traffic and data size. A custom domain is the only likely cost.
- **Maintenance.** Staff manage content in the back office. A developer is needed only for new features or dependency updates.
- **Data ownership.** Everything is in one Postgres database that can be exported with `pg_dump` at any time.
- **Next steps, in order of value.** Review reminders, open-now status, a QR code on the PDF, search, women and pets filters, Excel export, reviewed machine translation for more languages, offline use.

## 11. Reference: the current guide

What the current website (`/es/guia-practica/`, Catalan at `/guia-practica/`, English at `/en/resource-guide/`) contains. Use it to check seed data and service types.

**Fixed blocks on the main page.** These are the Social Services that must always be shown (F5, P5):

- **SIS, Servicio de Inserción Social** (Ajuntament de Barcelona): Passeig Pujades 29, Metro L1 Arc de Triomf. Monday to Friday 8–14h, plus Tuesday and Thursday 16–19h.
- **SAIER** (immigrants, emigrants and refugees; aimed at non-EU nationals in Spain for less than 2 years): c/ Tarragona 141, Metro L3 Tarragona. Monday to Friday 9–15h, probably by appointment.
- **Winter night places** (December to March): ask in person on working days, 10–13h. There may be a waiting list.
- **Arrels orientation office**: c/ Riereta 24, baixos, 08001 Barcelona, Metro L2/L3 Paral·lel. Daily 9–12h and 15:30–18:30h.

**Fields used today:** address, "¿Cómo llegar?" (nearest metro line and station), hours, and access conditions as free text. Coordinates exist only inside Google Maps links.

**Category pages.** These map to the service types and filters.

| Category | URL |
| --- | --- |
| Descansar (rest, sleep) | `/es/guia-practica/descansar/` |
| Alimentarte (food) | `/es/guia-practica/alimentarte/` |
| Higiene y salud (hygiene, showers) | `/es/guia-practica/higiene/` |
| Protege tus cosas (luggage storage) | `/es/guia-practica/protege-tus-cosas/` |
| Buscar trabajo (job search) | `/es/guia-practica/buscar-trabajo/` |
| Conoce tus derechos (rights) | `/es/guia-practica/tus-derechos/` |
| Recursos para mujeres (women) | `/es/guia-practica/recursos-mujeres/` |
| Animales de compañía (pets) | `/es/guia-practica/animales/` |
| Víctima de delito o agresión (victims of crime or assault) | `/es/guia-practica/agresiones/` |
| Si consumes drogas (drug use) | `/es/guia-practica/drogas/` |
| Atención sanitaria (healthcare) | `/es/guia-practica/atencion-sanitaria/` |

Arrels contact: info@arrelsfundacio.org, +34 934 412 990.
