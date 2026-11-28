# Security and privacy

## Access control

- Every Server Action that changes data starts with `await requireStaff()`. A protected layout alone is not enough, because actions can be called directly.
- Two public actions are the only exceptions, and each can do exactly one thing:
  - The external form action may only insert a revision with `source: "external"` and `status: "pending"`. It must never accept a status, a resource id or a staff id from the request.
  - The "something is wrong" action (`reportProblemAction`) may only insert an open notice in `problem_reports` for a published resource, found by its slug. It never changes a resource and never accepts a status or a staff id.
- A token link gives read access to one resource's public fields and the right to propose a change. It never exposes internal fields.

## Data exposure

- `internal_notes`, `contact_person`, `contact_email`, `edit_token` and `password_hash` never leave the server for a public route. Select columns by name in `src/lib/guide/queries.ts`; never `select *` there.
- Do not pass a full database row to a Client Component. Map it to the public type first.
- Error messages shown to users never include SQL, stack traces or environment values.

## Sessions and passwords

- Hash passwords with `bcryptjs`, cost 10 or more. Never log a password or a hash.
- The session cookie is `httpOnly`, `sameSite=lax`, `secure` in production, and signed with `SESSION_SECRET`.
- The sign-in error is the same for an unknown email and a wrong password.
- There is no public sign-up route.
- `getSession()` reads the staff row on every request, so a removed account loses access at once.
- Sign-in is limited to 10 attempts per 15 minutes, per client address and per account (`src/lib/rate-limit.ts`).

## Input

- Validate on the server with Zod, whatever the client did.
- Queries use Drizzle's parameter binding. Never build SQL from strings.
- Render user-supplied text as text. Never use `dangerouslySetInnerHTML` with it.
- The external form has a honeypot field and a length limit on every text field.
- The external form accepts 10 submissions per hour per client address, and refuses new ones while more than 300 external submissions wait for review.
- A "something is wrong" notice has a honeypot field, a fixed list of kinds and a 500-character text limit. One client address may send 5 per hour, and new ones are refused while more than 500 wait for staff. The text is internal: it is shown only in the back office, as plain text.
- Rate-limit keys are salted hashes. Never store a raw IP address or email in `rate_limits`.

## Secrets

- Secrets live in `.env.local`, which is ignored by git. Never commit a real connection string, and never print one.
- Only variables that are safe in the browser may start with `NEXT_PUBLIC_`.

## Privacy

- The guide stores information about resources, not about the people who use it. A "something is wrong" notice holds the resource, the kind of problem and the optional text: no name, address or device.
- No analytics, tracking pixels, advertising scripts or third-party cookies on public pages.
- The PDF route logs nothing about which filters a person chose.
- The visitor's position ("show where I am", or a point they set on the guide map) is asked for only when they press the button, and is kept in the browser (`src/lib/my-location.ts`). If they refuse, the guide works without it and shows no error.
- A device or hand-set position reaches the server only when the visitor ticks "include my position" for the PDF. The centre of the selected districts is sent with every download, without the tick, because it reveals nothing beyond the districts already in the address. Either way it is rounded to three decimals (about 100 m) in the browser, sent in a POST body (never in the URL, which hosting logs keep), and validated with `parsePrintPosition()` in `src/lib/validation/print-position.ts`. The server never logs, stores or caches it.

## Secret update links

- A link holds a 192-bit random token. Staff can replace it from the resource page; the old link stops working at once.
- Pages under `/{locale}/submit` send `Referrer-Policy: no-referrer` and `noindex`.

## PDF route

- Built PDFs are cached per language, filters and day, tagged like the guide, so repeated downloads cost nothing.
- A PDF with the visitor's position is built outside that cache, so the server keeps no record of where anyone was.
- It needs no sign-in. A per-address request limit belongs in the hosting firewall, not in a table of visitor addresses.
- By default the PDF map is drawn from data stored in the repository and contacts nobody. Only with `PRINT_MAP=tiles` does the server (never the visitor) fetch map tiles from OpenStreetMap; those requests carry tile coordinates only, with a generic client name.

## Headers

- Every response sends `X-Content-Type-Options: nosniff`, a `Referrer-Policy` and a `Permissions-Policy`; the `X-Powered-By` header is off.
- The `Permissions-Policy` allows geolocation for our own origin on public routes only; `/admin` turns it off.

- Public routes may be framed by `arrelsfundacio.org`. `/admin` may not be framed by anyone.
- External form pages and all `/admin` pages send `noindex`.
