# Testing

- Unit tests use Vitest and sit beside the file they test as `name.test.ts`.
- Test pure logic: validation schemas, filter parsing, `pick()`, the revision-to-rows mapper, the public resource mapper, map projection.
- Tests do not connect to Neon. Keep database calls in thin functions and test the pure helpers they call.
- Each bug fix comes with a test that fails without the fix.
- Before saying a task is done, run `npm run lint`, `npm run test` and `npm run build`, and report the real result.
- The full flow is verified by hand with the ten steps in PRD section 9. Use the `verify-flow` skill to run them.
- Three behaviours must always have a test:
  1. Social Services resources are returned for every filter combination.
  2. The public resource type contains no internal field.
  3. An untranslated field falls back to Spanish.
