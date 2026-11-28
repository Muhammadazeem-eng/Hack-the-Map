# TASKS

Checklist for [PLAN.md](PLAN.md). Tick a task only when its "Done when" line in the plan is true. Numbers match the plan. Ideas for later go in [BACKLOG.md](BACKLOG.md).

## Phase 0: Foundation

- [x] 1. Install dependencies and scripts
- [x] 2. Database schema pushed to Neon
- [x] 3. Shared types, districts and validation schema, with tests
- [x] 4. Translations for es, ca, en, with tests
- [x] 5. Design tokens, layouts, header, footer, language switcher
- [x] 6. Staff sign-in and protected back office layout
- [x] 7. Seed script: service types, staff account, resource data prepared

## Phase 1: Back office

- [x] 8. Revision logic: save, publish, reject, activate, deactivate; seed resources loaded
- [x] 9. Resource form with services, hours and location picker
- [x] 10. Resource list, create and edit screens
- [x] 11. Review queue and review screen with comparison
- [x] 12. External form, blank and pre-filled by token
- [x] 13. Test that internal fields never reach public output

## Phase 2: Digital guide

- [x] 14. Public queries and filter parsing, with tests
- [x] 15. Filter bar for service type and district
- [x] 16. List view with the Social Services block
- [x] 17. Map view with numbered markers
- [x] 18. Guide page with view toggle and download button
- [x] 19. Resource sheet and embedding headers

## Phase 3: Print guide

- [x] 20. PDF document layout
- [x] 21. Print map with district outlines and numbered markers
- [x] 22. PDF download route

## Phase 4: Finish

- [x] 23. Lint, tests and build pass
- [ ] 24. Plan, security and accessibility reviews run and fixed (security review run and fixed; plan and accessibility reviews still to run)
- [ ] 25. Deployed, and the ten verification steps in PRD section 9 pass

## Acceptance criteria (PRD section 8)

- [x] 1. Back office requires sign-in
- [x] 2. Resource with two services saved as draft
- [x] 3. Drafts and pending entries are not public
- [x] 4. Validated entry appears without a redeploy
- [x] 5. Pending change does not replace published content
- [x] 6. External submissions reach the review queue
- [x] 7. Internal notes appear on no public page or PDF
- [x] 8. Deactivate and reactivate without data loss
- [x] 9. Map markers show resource information
- [x] 10. List matches the map
- [x] 11. Combined service and district filter works
- [x] 12. Social Services always visible
- [x] 13. Sheet shows all nine items
- [x] 14. Works at 375px and by keyboard
- [x] 15. Language switch with Spanish fallback
- [ ] 16. Guide loads in an iframe on an allowed site (header is sent; not yet tried from arrelsfundacio.org)
- [x] 17. Complete guide PDF
- [x] 18. Filtered PDF matches the screen
- [x] 19. PDF map numbers match entries, date shown
- [ ] 20. PDF legible in greyscale (designed in black and white with maroon headings only; not yet printed on paper)
- [x] 21. PDF reflects the latest validated data

## Phase 5: Redesign from the UI mock-ups

- [x] 26. Needs, open-now and the new filters, with tests
- [x] 27. Visual style: fonts, colours, header, footer, emergency bar
- [x] 28. Landing page
- [x] 29. Results page and resource panel
- [x] 30. Report a problem
- [x] 31. Back office restyle, search, counts, history, export
- [x] 32. Roles, register a call, review interval
- [x] 33. Organisation wizard in five steps
