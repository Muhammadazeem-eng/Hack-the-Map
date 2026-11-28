---
name: verify-flow
description: Runs the end-to-end check of the Arrels street guide, from an external submission through validation, the public map, filtering and the PDF. Use before a demo, before a deploy, and after any change to publishing, filters or the PDF.
---

# Verify the full flow

This is the flow Arrels asked to see working. It crosses all three blocks, so it catches breaks that unit tests miss.

## Before starting

1. Run `npm run lint`, `npm run test` and `npm run build`. Stop and report if any fails.
2. Make sure the database is seeded: `npm run db:seed`.
3. Start the app with `npm run dev`, or use the deployed URL.
4. Have the staff email and password from `.env.local` ready. Do not print them.

## Steps

Do each step and record pass or fail with what you saw.

1. Open `/es/submit` without being signed in. Submit a new resource named "Recurso de prueba" in Ciutat Vella with one shower service, Monday to Friday, 9:00 to 12:00. Put "NOTA INTERNA 123" in the notes for Arrels field.
2. Open `/es`. "Recurso de prueba" must not be shown.
3. Sign in at `/admin/login`. The submission must be in the review queue, marked as external.
4. Open it. Set its position on the map, change the closing time to 13:00, and choose "Validate and publish".
5. Open `/es`. The resource must have a marker on the map and a row in the list.
6. Open its sheet. Hours must read 9:00 to 13:00. Search the page source for "NOTA INTERNA 123"; it must not be there.
7. Select the "Showers" filter and the "Ciutat Vella" district. The resource is shown, resources without showers are hidden, and the Social Services block is still shown. Districts do not hide places (PRD F4): the map shows "Estás aquí" at the centre of Ciutat Vella instead.
8. Press the download button. The PDF must contain the resource, a map with numbered markers, the Social Services block and today's date. It must not contain "NOTA INTERNA 123".
9. In the back office, edit the resource, change the phone number and save as pending. The public sheet must still show the old number. Validate the change; the sheet must now show the new number.
10. Deactivate the resource. It must be gone from the guide and from a new PDF.

## Extra checks

- Repeat step 7 with three other filter combinations. Social Services must be shown every time.
- Open `/ca` and `/en`. The interface is translated and untranslated content appears in Spanish.
- Resize to 375px. No horizontal scrolling; the list and map toggle works.
- Open `/admin` in a private window. It must redirect to the sign-in page.
- Print the PDF in greyscale, or view it in greyscale. Everything must be readable.

## Cleaning up

Delete or deactivate "Recurso de prueba" so it does not appear in the demo.

## Reporting

Give a table of the ten steps with pass or fail. For each failure, give the step, what was expected, what happened, and the file you think is responsible. Do not report the flow as passing unless all ten steps passed.
