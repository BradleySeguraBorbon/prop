# Common SQL mistakes

Mistakes that the rules in `CLAUDE.md` don't prevent on their own.

## Functions

- `create or replace` replaces the whole body. Start from the current version, or whatever another migration added is silently lost.
- Changing the parameters creates a second function instead of replacing the first. Use `drop function` on the old one and repeat its grants.
- A `security definer` function bypasses RLS, **including the restrictive policies**. If it writes to the paid area, it must check the permission, the plan (`is_property_active`, error `PLAN_REQUIRED`) and, when it writes to tickets, the active contract (`is_contract_open`).
- Functions used only by other functions are also revoked from `authenticated`, like `notify`. Trigger functions can't be called directly.

## Policies and grants

- A restrictive policy only narrows access. Without a permissive one, nobody gets in.
- For `update`, a restrictive policy uses `using (true)` and puts the condition in `with check`. The user then gets an error instead of a change that affects 0 rows.
- `delete` is not blocked by the plan: removing something is always allowed.
- Write the grants of every new table explicitly instead of relying on Supabase defaults. `anon` gets access only if the table belongs to the public catalog.
- If the table already has column grants (`users`, `properties`, `tickets`, `notifications`), a new column can't be edited until it is granted.
- Tables that belong to the owner rather than a property, such as providers, can't use `is_property_active`. `owner_active_units` is not exposed to the client, so wrap it in a `security definer` function that returns a boolean.

## Enums and existing data

- A new enum value can't be used in the transaction that adds it. Put it in its own migration, before the one that uses it.
- When adding one, check every `case` and comparison on that enum in functions, policies and the app.
- The database already has data: a `not null` column needs a default or a backfill first, and existing rows must satisfy a new `check`.

## Concurrency

- Enforce "only one active" with a partial unique index. An `if exists` only gives a clearer error.
- Before changing a status read in the same function, lock the row with `for update`.
