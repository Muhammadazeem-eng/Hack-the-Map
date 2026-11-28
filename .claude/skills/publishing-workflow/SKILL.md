---
name: publishing-workflow
description: How resource information moves from draft to public in the Arrels street guide. Load before changing anything in src/lib/revisions.ts, the back office forms, the external form, the review screens, or any code that decides what the public guide and PDF can see.
---

# Publishing workflow

The guide's value depends on one promise: a person who reads it can trust it. This skill describes the model that keeps that promise. Follow it whenever you touch how data is saved or shown.

## Two layers

| Layer | Tables | Written by | Read by |
| --- | --- | --- | --- |
| Live | `resources`, `services`, `service_hours` | `publishRevision()` only (content); `setResourceActive()` and `setServiceActive()` (flags) | Public guide, resource sheet, PDF, and the back office when it starts an edit |
| Proposed | `revisions` | `saveRevision()`, `rejectRevision()`, `publishRevision()` | Back office only |

A revision's `payload` is a full `ResourceInput`: the resource and all its services and hours, as one JSON snapshot. It is not a partial patch.

## Statuses

```
draft ──► pending ──► published
              └─────► rejected
```

- `draft`: staff work in progress. Only staff can create it.
- `pending`: waiting for validation. Staff or the external form can create it.
- `published`: validated by a staff member and copied into the live tables. Kept afterwards as history.
- `rejected`: declined, with a note.

"Validated" and "published" are one step in this app. There is no validated-but-hidden state; use the active flag to hide a resource.

## What each action does

**Staff save a draft or send to review.** `saveRevision(input, { status, source: "staff", resourceId?, revisionId?, staffId })`. Live tables are not touched.

**An organisation submits the form.** `saveRevision(input, { status: "pending", source: "external", resourceId?, submitter })`. The action sets status and source itself; it never reads them from the request. `resourceId` comes only from looking up the `edit_token` on the server. For an update, `saveRevision()` strips any internal field the request carried and copies in the internal notes, contact and map position Arrels already holds, so validating the change does not erase them.

**Staff validate.** `publishRevision(revisionId, staffId)` in one transaction:

1. Load the revision and validate its payload with `resourceInputSchema` again.
2. If `resource_id` is null, insert the resource with a new slug and `edit_token`, and store the id on the revision. Otherwise update the resource row.
3. Delete that resource's services and hours and insert them from the payload, preserving each service's `is_active` flag when a service with the same type already existed.
4. Set `last_reviewed_at` on the resource, and `status = "published"`, `reviewed_by`, `reviewed_at` on the revision.
5. The Server Action that called it then calls `refreshGuide()` from `src/lib/guide/cache.ts`, so the public guide shows the change. `publishRevision()` itself has no Next.js imports, which lets the seed and import scripts use it.

**Staff reject.** `rejectRevision(revisionId, staffId, note)`. Live tables are not touched.

**Staff deactivate or reactivate.** `setResourceActive()` or `setServiceActive()`, then `refreshGuide()`. No data is deleted.

## Rules to keep

1. Never write resource content to a live table outside `publishRevision()`.
2. Never show revision data on a public route. The token form pre-fills from live tables, not from a pending revision.
3. A pending revision for a published resource leaves the public version unchanged until it is validated.
4. Never auto-publish, even for a change that looks trivial, and even when the submitter is known.
5. Public queries filter on `resources.is_active` and `services.is_active`. A resource with no active service is not shown.
6. Internal fields are part of `ResourceInput` in staff mode and are stripped from the form in external mode. They are never part of `PublicResource`.
7. Publishing is the only place `last_reviewed_at` changes.

## When adding a field

1. Add the column in `src/db/schema.ts` and run `npm run db:push`.
2. Add it to `resourceInputSchema`.
3. Add it to the form, and decide whether external mode shows it.
4. Map it in `publishRevision()`.
5. If it is public, add it to `PublicResource`, to the query in `src/lib/guide/queries.ts`, to the sheet and to the PDF. If it is internal, do none of these.
6. Add it to the comparison view on the review screen.

## Checks before finishing

- A draft and a pending entry are absent from `/es`, from the sheet URL and from the PDF.
- Editing a published resource and saving as pending does not change the public sheet.
- The public guide updates after validation without a redeploy.
- Text typed in an internal field appears in no public page source and in no PDF.
