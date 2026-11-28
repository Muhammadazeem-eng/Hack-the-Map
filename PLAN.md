# PLAN: implementation tasks

The spec is [PRD.md](PRD.md). Requirement IDs (B1, F4, P2, X3) and acceptance criteria numbers refer to it. The matching checklist is [TASKS.md](TASKS.md).

Tasks are ordered. Each one names the files it touches and what must be true when it is finished. A reviewer should be able to check the code against this file task by task.

## Time budget

The team has 3 to 4 hours. After Phase 0, the three phases depend only on the schema and on `src/lib/guide/queries.ts`, so three people can work on them at the same time.

| Phase | Tasks | Time | Track |
| --- | --- | --- | --- |
| 0. Foundation | 1 to 7 | 45 min | Everyone, in order |
| 1. Back office | 8 to 13 | 70 min | Person A |
| 2. Digital guide | 14 to 19 | 60 min | Person B |
| 3. Print guide | 20 to 22 | 40 min | Person C |
| 4. Finish | 23 to 25 | 25 min | Everyone |

If time runs short, cut in this order: outlines on the PDF map (keep markers and district labels), the pre-filled token form (keep the blank form), the Catalan and English content of the seed data (keep the translated interface).

## Phase 0: Foundation

**1. Install dependencies and scripts**

- Files: `package.json`, `next.config.ts`, `vitest.config.ts`, `.env.example`
- Already installed with the Neon setup: `pg`, `drizzle-orm`, `@vercel/functions`, `@neon/config`, `@neon/env`, `server-only`.
- Add `zod`, `bcryptjs`, `jose`, `leaflet`, `react-leaflet`, `@react-pdf/renderer`, `lucide-react`; dev: `drizzle-kit`, `tsx`, `vitest`, `dotenv`, `@types/leaflet`.
- Add scripts `db:push`, `db:seed`, `db:studio`, `test`.
- Add `@react-pdf/renderer` to `serverExternalPackages` in `next.config.ts`.
- Add `SESSION_SECRET`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` and `NEXT_PUBLIC_SITE_URL` to `.env.example`.
- Done when `npm run build` still passes.

**2. Database schema**

- Files: `src/db/schema.ts`, `src/db/index.ts`, `drizzle.config.ts`
- Define the six tables in PRD section 6 with enums for `district`, `revision_status`, `revision_source`, `women_specific` and `pets_policy`.
- `src/db/index.ts` already exports `db` on a pooled `pg` connection. Pass the schema to `drizzle()` there.
- `drizzle.config.ts` must use `DATABASE_URL_UNPOOLED`. Schema changes fail in confusing ways over the pooled connection.
- Done when `npm run db:push` creates the tables in Neon. (B1, B3)

**3. Shared types, districts and validation**

- Files: `src/lib/types.ts`, `src/data/districts.ts`, `src/lib/validation/resource.ts`, `src/lib/validation/resource.test.ts`
- `districts.ts` lists the ten districts with slug, name and centroid coordinates.
- `resourceInputSchema` validates a whole resource with its services and hours. It is the single schema for both forms and for publishing.
- Done when tests cover a valid input, a missing name, a service with no type, and closing time before opening time.

**4. Translations**

- Files: `src/lib/i18n.ts`, `src/i18n/es.json`, `src/i18n/ca.json`, `src/i18n/en.json`, `src/lib/i18n.test.ts`
- `getDictionary(locale)`, `pick(text, locale)` with fallback to Spanish, and `isLocale()`.
- Done when tests cover fallback for a missing translation and for a null value. (AC 15)

**5. Design tokens and layouts**

- Files: `src/app/globals.css`, `src/app/(public)/[locale]/layout.tsx`, `src/app/(admin)/admin/layout.tsx`, `src/proxy.ts`, `src/components/ui/` (Button, Field, Chip, StatusBadge), `src/components/SiteHeader.tsx`, `src/components/SiteFooter.tsx`, `src/components/LanguageSwitcher.tsx`; delete `src/app/layout.tsx` and `src/app/page.tsx`
- Apply [design-system/hack-the-map/MASTER.md](design-system/hack-the-map/MASTER.md): tokens in `@theme`, Atkinson Hyperlegible through `next/font`, a skip link, a visible focus ring.
- Two root layouts, one per route group, each setting `<html lang>`. `proxy.ts` redirects `/` to `/es`.
- The header shows the logo if `public/brand/arrels-logo.png` exists and the text "Arrels Fundació" otherwise. The footer shows #nadiedurmiendoenlacalle. `?embed=1` hides both.
- Done when `/es`, `/ca` and `/en` render the shell at 375px with no horizontal scroll. (X1, X2, X4, X5)

**6. Authentication**

- Files: `src/lib/auth.ts`, `src/app/(admin)/admin/login/page.tsx`, `src/app/(admin)/admin/login/actions.ts`, `src/app/(admin)/admin/(protected)/layout.tsx`
- Session is a `jose`-signed cookie: `httpOnly`, `secure` in production, `sameSite=lax`, 8 hour expiry.
- The protected layout calls `requireStaff()`. Every server action calls it again.
- Done when acceptance criterion 1 passes. (B13)

**7. Seed data**

- Files: `src/db/seed.ts`, `src/db/seed-data.ts`
- Insert the service types, with `social-services` marked `always_visible`, and one staff account from the environment variables.
- Prepare `seed-data.ts`: about 20 resources from the current public guide with coordinates, as `ResourceInput` values. Include SIS and SAIER as Social Services. The resources are loaded in task 8, once publishing exists.
- Done when `npm run db:seed` can be run twice without duplicating rows.

## Phase 1: Back office

**8. Revision logic**

- Files: `src/lib/revisions.ts`, `src/lib/revisions.test.ts`, `src/lib/slug.ts`, `src/db/seed.ts`
- Implement the five functions in PRD section 6. `publishRevision()` runs in one transaction. Server Actions call `refreshGuide()` afterwards.
- Extend the seed script to load the resources in `seed-data.ts` by calling `saveRevision()` then `publishRevision()`, so the seed uses the real path.
- Done when tests cover the pure helper that turns a `ResourceInput` into rows, the live tables are only written from this file, and the seeded resources are in the database. (B9 to B12)

**9. Resource form**

- Files: `src/components/admin/ResourceForm.tsx`, `src/components/admin/ServiceFieldset.tsx`, `src/components/admin/HoursEditor.tsx`, `src/components/admin/LocationPicker.tsx`
- One form component used by the back office and the external form. A `mode` prop hides internal fields and the location picker in external mode.
- Services can be added and removed. Each has a type, description, hours per weekday, access conditions, appointment, women and pets fields.
- Errors appear next to the field and in a focusable summary at the top.
- Done when the form submits a value that passes `resourceInputSchema`. (B2, B3, B4)

**10. Resource list, create and edit**

- Files: `src/app/(admin)/admin/(protected)/resources/page.tsx`, `src/app/(admin)/admin/(protected)/resources/[id]/page.tsx`, `src/app/(admin)/admin/(protected)/resources/actions.ts`
- The list shows name, district, number of services, status and active flag, with a text status badge.
- Buttons: "Save draft", "Send to review", "Validate and publish". Toggles for activating and deactivating a resource or a service. A "Copy update link" button for the token URL.
- Editing a published resource starts from its live data and saves a new revision.
- Done when acceptance criteria 2, 3, 4 and 8 pass. (B2, B5, B6)

**11. Review queue and review screen**

- Files: `src/app/(admin)/admin/(protected)/page.tsx`, `src/app/(admin)/admin/(protected)/revisions/[id]/page.tsx`, `src/app/(admin)/admin/(protected)/revisions/actions.ts`, `src/components/admin/RevisionDiff.tsx`
- The queue lists pending revisions from both sources with source, submitter and date.
- The review screen shows changed fields beside the published values, lets staff edit, then validate or reject with a note.
- Done when acceptance criterion 5 passes. (B8, B10, B11, B12)

**12. External form**

- Files: `src/app/(public)/[locale]/submit/page.tsx`, `src/app/(public)/[locale]/submit/[token]/page.tsx`, `src/app/(public)/[locale]/submit/actions.ts`, `src/app/(public)/[locale]/submit/thanks/page.tsx`
- With no token, a blank form. With a valid token, the form pre-filled from the live resource. An unknown token shows "not found".
- `noindex`, a honeypot field, server-side validation. The action can only create a `pending` revision with source `external`.
- Done when acceptance criterion 6 passes. (B7)

**13. Internal field check**

- Files: `src/lib/guide/queries.test.ts`
- A test asserts that the `PublicResource` mapper output has no `internal_notes`, `contact_person`, `contact_email` or `edit_token` key.
- Done when the test passes and acceptance criterion 7 is confirmed by hand. (B4)

## Phase 2: Digital guide

**14. Public queries and filters**

- Files: `src/lib/guide/queries.ts`, `src/lib/guide/filters.ts`, `src/lib/guide/filters.test.ts`
- `getGuide()` selects only active resources and active services, uses `"use cache"` with `cacheTag("guide")`, and returns `matches` and `socialServices`.
- `parseFilters()` ignores unknown slugs.
- Done when tests cover empty filters, unknown values, and the round trip through `filtersToQuery()`. (F4, F5)

**15. Filter bar**

- Files: `src/components/guide/FilterBar.tsx`, `src/components/guide/ViewToggle.tsx`
- Service types and districts as toggle chips with icon and text, `aria-pressed`, and a "Clear filters" button. Changing a filter updates the URL.
- A sentence above the results states how many resources match, for screen readers through `aria-live`.
- Done when acceptance criterion 11 passes with keyboard only. (F4, X3, X4)

**16. List view**

- Files: `src/components/guide/ResourceList.tsx`, `src/components/guide/ResourceCard.tsx`, `src/components/guide/SocialServicesBlock.tsx`
- Cards are numbered and show name, address, district, service icons with labels, and a link to the sheet. The Social Services block is a separate, titled section.
- Done when acceptance criteria 10 and 12 pass. (F3, F5)

**17. Map view**

- Files: `src/components/guide/GuideMap.tsx`, `src/components/guide/GuideMapLoader.tsx`
- Leaflet loaded on the client only. Numbered markers that match the list numbers. Social Services markers use a different shape as well as a different number style. A marker opens a popup with name, services and a link to the sheet.
- Done when acceptance criterion 9 passes. (F1, F2, X3)

**18. Guide page**

- Files: `src/app/(public)/[locale]/page.tsx`, `src/components/guide/DownloadButton.tsx`
- Composes the filter bar, view toggle, list, map and download button. Reads `searchParams` inside a `<Suspense>` boundary. On wide screens the list and map sit side by side; on phones the toggle switches between them.
- The download button links to `/api/guide/pdf` with the current locale and filters.
- Done when acceptance criterion 14 passes. (F7, F8, X1)

**19. Resource sheet and embedding**

- Files: `src/app/(public)/[locale]/resource/[slug]/page.tsx`, `src/components/guide/ServiceSection.tsx`, `src/components/guide/HoursTable.tsx`, `next.config.ts`
- The sheet shows the nine items in F6, the "last reviewed" date, a Google Maps link and a small map.
- Headers: allow framing of public routes by `arrelsfundacio.org`, forbid framing of `/admin`.
- Done when acceptance criteria 13 and 16 pass. (F6, F9)

## Phase 3: Print guide

**20. PDF document**

- Files: `src/lib/pdf/GuideDocument.tsx`, `src/lib/pdf/styles.ts`, `public/fonts/AtkinsonHyperlegible-Regular.ttf`, `public/fonts/AtkinsonHyperlegible-Bold.ttf`
- A4, black text on white, maroon used only for headings and rules. Header with the Arrels name, slogan, generation date and the filters applied. Numbered resource entries grouped by service type, each with address, how to get there, phone, services, hours and access conditions. A Social Services section that is always present.
- Done when a document renders to a buffer in a script. (P3, P5, P6, P8)

**21. Print map**

- Files: `src/lib/pdf/DistrictMap.tsx`, `src/data/district-outlines.ts`, `src/lib/pdf/project.ts`, `src/lib/pdf/project.test.ts`
- Vector map: district outlines, district name labels, and numbered markers that match the entry numbers. `project()` converts latitude and longitude to page coordinates.
- Outlines come from Barcelona's open data district boundaries, simplified. If they cannot be prepared in time, draw labels at the district centroids and markers only.
- Done when `project()` is tested and markers land in the right district. (P4)

**22. PDF route**

- Files: `src/app/api/guide/pdf/route.ts`
- `GET` parses `locale` and filters with `parseFilters()`, calls `getGuide()`, renders the document and returns `application/pdf` with a dated filename.
- Done when acceptance criteria 17 to 21 pass. (P1, P2, P7)

## Phase 4: Finish

**23. Automated checks**

- Run `npm run lint`, `npm run test` and `npm run build`. Fix every failure.

**24. Reviews**

- Run the `plan-reviewer`, `security-reviewer` and `accessibility-reviewer` agents in `.claude/agents/`. Fix what they confirm.

**25. Deploy and verify**

- Files: `README.md`
- Deploy to Vercel with the environment variables set. Run the ten steps in PRD section 9 on the deployed site. Update the README with the live URL and the setup commands.

## Phase 5: Redesign from the UI mock-ups

The mock-ups are 19 desktop screens (landing, results, resource panel, report modal, staff screens, organisation wizard). Decisions taken where the mock-ups are silent: headings in Roboto Slab and body text in Archivo; phone layouts are ours; the public category list is the landing page's eight needs, mapped onto the existing service types in `src/data/needs.ts`, so no data changes.

**26. Needs, open-now and the new filters** — `src/data/needs.ts`, `src/lib/guide/open-now.ts`, `src/lib/guide/filters.ts`, tests. Eight needs; open, closed and opening-later status in Barcelona time, with overnight hours; filters for women, pets and open now; open places first.

**27. Visual style** — `src/app/globals.css`, `src/lib/fonts.ts`, `src/components/ui/*`, `SiteHeader`, `SiteFooter`, `EmergencyBar`. Beige, ink and maroon with hard-edged cards.

**28. Landing page** — `src/app/(public)/[locale]/page.tsx`, `src/components/landing/*`. Hero with real counts, need picker with a live count, map teaser, Social Services bands, three cards for professionals (the third links to Arrels' locator page), staff link in the footer.

**29. Results and resource panel** — `src/app/(public)/[locale]/guia/page.tsx`, `src/app/(public)/[locale]/resource/[slug]/page.tsx`, `src/components/guide/*`. Filter bars, list beside the map, status badges, week strip per service, print one resource.

**30. Report a problem** — anonymous notices from the resource panel, with a staff list.

**31. Back office restyle** — sidebar, summary counts, search, expired reviews, history timeline, CSV export.

**32. Roles, register a call, review interval** — editor and reviewer, nobody validates their own change, "nothing changed" confirmations.

**33. Organisation wizard** — five steps, pre-filling public fields only.

Left for after the hackathon: SMS code, email sending, Arabic.
