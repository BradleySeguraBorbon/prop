# Project settings

To use this skill in another project, rewrite this file and [checks.json](checks.json), which holds the check commands, the integration branch, and the locations of translations and the API.

Add a new package or test command to `checks.json`. A check with `needsScript` is reported as "not run" until that script exists in its `package.json`.

## API

- `api/.env` may point to the shared database, so any write affects everyone.
- Errors are `{ code, details }`. Compare the `code`, not only the status.
- `POST /search/ai` uses the Gemini quota, `POST /checkout` can activate a plan, and `POST /webhooks/payments` completes payments: always ask first.
- `GET /geocode/*` calls Nominatim, a public service. Make only the calls you need, one per second at most.

## Test account

Each person can create `api/.env.test.local`, which git ignores:

```
TEST_USER_EMAIL=<email of a test account>
TEST_USER_PASSWORD=<its password>
```

`as:<email>` uses the same password with another account, to compare roles. The README section "Datos semilla y pruebas" lists the test accounts and their roles. Never use a real person's account.

## App

There are no automated tests for screens. Behavior and appearance are "Needs you": give the role to sign in with, the screen, the action and the expected result, in both languages if text changed.

## Database

- `supabase/tests/verify_rls.sql` tests the access rules. It is run by hand in the SQL Editor and its results appear in the final error message, so it is "Needs you".
- Changes in a migration that hasn't been applied can't be checked through the API. Say so instead of blaming the endpoint.
- Never run `supabase db push` or `supabase db reset` to verify something.
