# Code style

Only the rules that differ from Next.js and TypeScript defaults.

- Server Components by default. Add `"use client"` only to leaf components that need state, effects or browser APIs (filter chips, the map, the hours editor).
- Mutations are Server Actions in an `actions.ts` file beside the page. Do not add an API route for a mutation. The only route handlers are downloads: the PDF, and the staff-only CSV export.
- Validate every action input with the Zod schema in `src/lib/validation/`. Never trust a type assertion on form data.
- Database access goes through `src/lib/`. Pages and components do not build queries.
- Import with the `@/` alias, not long relative paths.
- No `any`. No non-null `!` on database results; handle the missing case.
- Name files for components in PascalCase and everything else in kebab-case.
- User-facing text comes from `src/i18n/*.json`. Add a key to all three files in the same change.
- Dates and times: store opening hours as `HH:MM` strings and weekdays as 1 (Monday) to 7 (Sunday). Format for display in one helper, not inline.
- Keep the dependency list short. Ask before adding a package that PLAN.md does not name.
- Comments explain why, not what. No commented-out code.
