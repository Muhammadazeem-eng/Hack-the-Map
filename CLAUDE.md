# Hack the Map: Arrels street guide

One app with three connected parts: a staff back office, a public guide with a map, and PDF generation. Spec: @PRD.md. Work order: PLAN.md. Progress: TASKS.md, tick tasks as they are finished. Ideas for after the MVP go in BACKLOG.md, not in TASKS.md.

## Commands

```bash
npm run dev        # development server
npm run lint       # ESLint
npm run build      # production build; run before saying work is done
npm run test       # Vitest
npm run db:push    # apply schema
npm run db:seed    # load demo data: seed-data/arrels-seed-resources.json if present, else src/db/seed-data.ts
npm run db:import-excel -- "file.xlsx"   # Jotform export into the review queue, as pending
```

## Rules that must never be broken

- Nothing is public until staff validate it. Only `publishRevision()` in `src/lib/revisions.ts` writes resource content to the live tables.
- Public pages and the PDF read data only through `src/lib/guide/queries.ts`. Never import `src/db` in anything under `src/app/(public)`, `src/app/api/guide` or `src/components/guide`.
- Internal fields (`internal_notes`, `contact_person`, `contact_email`, `edit_token`) never appear in `PublicResource`.
- Social Services resources are shown with every filter combination, on screen and in the PDF.
- Every server action that changes data calls `requireStaff()` first. The two exceptions are the external form action, which can only create a `pending` revision, and the "something is wrong" action, which can only create an open notice for staff.
- Collect no data about people who use the guide: no analytics, no tracking, no accounts.
- Arrels' Excel export holds personal data. Never commit it or anything derived from it.
- No paid services and no service that needs an API key or billing account (Google Maps API, Mapbox, paid geocoders). Plain links to Google Maps are fine. See the development goals in PRD section 1.
- Ask before adding a dependency. Arrels has no developers to keep up with updates, so prefer what Next.js, Postgres and the browser already provide.

## Gotchas in this stack

- This is Next.js 16 and it differs from older versions. Read the bundled docs in `node_modules/next/dist/docs/01-app/` before using an API you are unsure about.
- `cacheComponents` is on. Reading the database, `cookies()`, or `searchParams` outside `<Suspense>` or `"use cache"` fails the build. Cached guide queries use `cacheTag("guide")`; after publishing, activating or deactivating, the Server Action calls `refreshGuide()`.
- A page with a param that is only known at request time (a token, an id) must await `params` inside `<Suspense>`, or the build fails.
- `params` and `searchParams` are Promises. Await them.
- Middleware is named `src/proxy.ts`.
- Tailwind 4 has no `tailwind.config`. Tokens live in `@theme` in `src/app/globals.css`.
- Leaflet needs `window`. Load the map with `next/dynamic` and `ssr: false` from a client component.
- Database: the app connects with `pg` over the pooled `DATABASE_URL` (`src/db/index.ts`). `drizzle-kit` must use `DATABASE_URL_UNPOOLED`. Env values come from `neon env pull`; never write them by hand or print them.
- PDF: `@react-pdf/renderer` cannot flow text between columns, crashes on bottom-anchored page numbers and drops text with a fixed height. Read the notes in `src/lib/pdf/` before changing layout there.
- Translatable columns are JSON `{ es, ca, en }`. Read them with `pick()`; Spanish is the fallback.

## More detail

- Code style: `.claude/rules/code-style.md`
- Design and accessibility: `.claude/rules/design.md` and `design-system/hack-the-map/MASTER.md`
- Security and privacy: `.claude/rules/security.md`
- Testing: `.claude/rules/testing.md`
