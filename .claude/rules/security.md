# Security and privacy

## Access control

- Every Server Action that changes data starts with `await requireStaff()`. A protected layout alone is not enough, because actions can be called directly.
- The external form action is the single exception. It may only insert a revision with `source: "external"` and `status: "pending"`. It must never accept a status, a resource id or a staff id from the request.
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

## Input

- Validate on the server with Zod, whatever the client did.
- Queries use Drizzle's parameter binding. Never build SQL from strings.
- Render user-supplied text as text. Never use `dangerouslySetInnerHTML` with it.
- The external form has a honeypot field and a length limit on every text field.

## Secrets

- Secrets live in `.env.local`, which is ignored by git. Never commit a real connection string, and never print one.
- Only variables that are safe in the browser may start with `NEXT_PUBLIC_`.

## Privacy

- The guide stores information about resources, not about the people who use it.
- No analytics, tracking pixels, advertising scripts or third-party cookies on public pages.
- The PDF route logs nothing about which filters a person chose.

## Headers

- Public routes may be framed by `arrelsfundacio.org`. `/admin` may not be framed by anyone.
- External form pages and all `/admin` pages send `noindex`.
