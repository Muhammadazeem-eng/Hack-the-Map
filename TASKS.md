# TASKS

Checklist for [PLAN.md](PLAN.md). Tick a task only when its "Done when" line in the plan is true. Numbers match the plan.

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

- [ ] 14. Public queries and filter parsing, with tests
- [ ] 15. Filter bar for service type and district
- [ ] 16. List view with the Social Services block
- [ ] 17. Map view with numbered markers
- [ ] 18. Guide page with view toggle and download button
- [ ] 19. Resource sheet and embedding headers

## Phase 3: Print guide

- [ ] 20. PDF document layout
- [ ] 21. Print map with district outlines and numbered markers
- [ ] 22. PDF download route

## Phase 4: Finish

- [ ] 23. Lint, tests and build pass
- [ ] 24. Plan, security and accessibility reviews run and fixed
- [ ] 25. Deployed, and the ten verification steps in PRD section 9 pass

## Acceptance criteria (PRD section 8)

- [x] 1. Back office requires sign-in
- [x] 2. Resource with two services saved as draft
- [ ] 3. Drafts and pending entries are not public
- [ ] 4. Validated entry appears without a redeploy
- [x] 5. Pending change does not replace published content (checked in the database; recheck on the public sheet in Phase 2)
- [x] 6. External submissions reach the review queue
- [ ] 7. Internal notes appear on no public page or PDF
- [x] 8. Deactivate and reactivate without data loss (checked in the database; recheck on the guide in Phase 2)
- [ ] 9. Map markers show resource information
- [ ] 10. List matches the map
- [ ] 11. Combined service and district filter works
- [ ] 12. Social Services always visible
- [ ] 13. Sheet shows all nine items
- [ ] 14. Works at 375px and by keyboard
- [ ] 15. Language switch with Spanish fallback
- [ ] 16. Guide loads in an iframe
- [ ] 17. Complete guide PDF
- [ ] 18. Filtered PDF matches the screen
- [ ] 19. PDF map numbers match entries, date shown
- [ ] 20. PDF legible in greyscale
- [ ] 21. PDF reflects the latest validated data
