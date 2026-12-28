---
name: db-migration
description: Create or review Supabase migrations in Prop from start to finish - SQL, RLS, grants, plan gating, translated codes, verify_rls.sql cases, local testing and generated types. Always use it when a task or issue touches the schema (table, column, enum, policy, function, trigger, cron job, bucket), even if nobody says "migration", and when reviewing a PR that contains one.
---

# Prop migrations

The schema rules are in `CLAUDE.md` and the access model is in `README.md`. This skill adds the order of work and the mistakes those rules don't prevent on their own.

**To review someone else's migration:** use steps 2 to 5 as a checklist and report the findings without editing.

## 1. Understand the change

1. Read the issue (`gh issue view <n>`) and the README sections it touches. If it depends on a table or function that doesn't exist yet, say so before continuing.
2. Find the current version of whatever will change in `supabase/migrations/`. A function can be redefined in several files, and only the last one counts:

   ```bash
   grep -lE "function public\.<name>\(" supabase/migrations/*.sql | tail -1
   ```

   The result may be a file that only changes its grants, so confirm that it contains the body.
3. Decide who can do what before writing SQL. For each new table, fill in read, create, edit and delete for: owner, `coadministrador`, `mantenimiento`, the contract's tenant, an unrelated user, `anon` and, if relevant, the agent.
4. If the issue leaves a cell unanswered, ask. A wrongly assumed permission is hard to notice later.

## 2. Write the migration

```bash
npx supabase migration new <descriptive_name>
```

Start with a comment that explains what changes and why. Use these as style references:

| Case | Example migration |
|---|---|
| Table with policies, plan gating and RPC | `20261001211814_contract_requests.sql` |
| Plan gating functions and policies | `20260927012033_plan_access_gate.sql` |
| Requiring an active contract | `20261005020916_ticket_writes_require_open_contract.sql` |
| Column grants and guard trigger | `20260926221843_rls_tickets.sql` |
| Logbook codes | `20260927192333_contract_event_codes.sql` |
| Notifications and `pg_cron` | `20261012013616_notification_codes.sql` |

### Common mistakes

**Functions**
- `create or replace` replaces the whole body. Start from the current version, or whatever another migration added is silently lost.
- Changing the parameters creates a second function instead of replacing the first. Use `drop function` on the old one and repeat its grants.
- A `security definer` function bypasses RLS, **including the restrictive policies**. If it writes to the paid area, it must check the permission, the plan (`is_property_active`, error `PLAN_REQUIRED`) and, when it writes to tickets, the active contract (`is_contract_open`).
- Functions used only by other functions are also revoked from `authenticated`, like `notify`. Trigger functions can't be called directly.

**Policies and grants**
- A restrictive policy only narrows access. Without a permissive one, nobody gets in.
- For `update`, a restrictive policy uses `using (true)` and puts the condition in `with check`. The user then gets an error instead of a change that affects 0 rows.
- `delete` is not blocked by the plan: removing something is always allowed.
- Write the grants of every new table explicitly instead of relying on Supabase defaults. `anon` gets access only if the table belongs to the public catalog.
- If the table already has column grants (`users`, `properties`, `tickets`, `notifications`), a new column can't be edited until it is granted.
- Tables that belong to the owner rather than a property, such as providers, can't use `is_property_active`. `owner_active_units` is not exposed to the client, so wrap it in a `security definer` function that returns a boolean.

**Enums and existing data**
- A new enum value can't be used in the transaction that adds it. Put it in its own migration, before the one that uses it.
- When adding one, check every `case` and comparison on that enum in functions, policies and the app.
- The database already has data: a `not null` column needs a default or a backfill first, and existing rows must satisfy a new `check`.

**Concurrency**
- Enforce "only one active" with a partial unique index. An `if exists` only gives a clearer error.
- Before changing a status read in the same function, lock the row with `for update`.

### If the migration is for the agent

- Agent functions receive the run ID and derive the ticket and property from it. They never accept a ticket, property or owner as a parameter, so the model can't request another account's data.
- They also check that the caller is the agent's account and that the run is in a state that allows the action.
- The agent has no direct table access and doesn't use `service_role`.
- Reasoning never goes in `contract_events` or notifications, because tenants can read them.
- An approved action runs with the approver's permissions.
- Changes made by the agent itself don't queue new runs.

## 3. Update the app for new codes

A missing translation doesn't break the build: the user just sees a generic text. Always add both `es` and `en`.

| New code | Where |
|---|---|
| Error (`UPPERCASE`) | `errors` in `app/src/lib/i18n/common.es.json` and `common.en.json`; the `detail` fields are the text's parameters. Only letters and `_`, because `translateError` doesn't recognize digits |
| `event_code` | The `contract_events_event_code_check` constraint (recreate it with **all** codes), `EVENT_KEYS` in `app/src/features/contracts/hooks/useEventText.ts`, and the `contracts` i18n files |
| Notification code | `app/src/features/notifications/hooks/useNotificationText.ts`, its i18n files, and `navigation.ts` if it opens a different screen |
| Visible enum value | Search `app/src` for an existing value of the same enum and complete every list and translation |

A new `event_code` also goes through `notify_contract_event`: decide whether it notifies anyone.

## 4. Add cases to `supabase/tests/verify_rls.sql`

Add them before the final report block ("Reporte final"), using the `pg_temp.login` and `pg_temp.ok` helpers, with `reset role` after each user. Cover the permission table from step 1, especially what **must fail**:

- the unrelated user and the role without permission;
- writes without an active plan, while reads keep working;
- protected columns;
- for the agent, a run that belongs to another owner.

An `update` blocked by a policy's `using` raises no error, so check that `row_count = 0`. When there is an error, catch the expected one. With `when others`, a misspelled name also counts as a PASS:

```sql
begin
  insert into ...;
  perform pg_temp.ok('X. Tenant cannot create providers', false);
exception when insufficient_privilege then
  perform pg_temp.ok('X. Tenant cannot create providers', true);
end;
```

For a custom code, use `when raise_exception` and compare `sqlerrm` with the code.

## 5. Test locally

Requires Docker running and a `supabase/seed.sql` that creates the test accounts.

```bash
npx supabase start
npx supabase db reset --local
docker exec -i supabase_db_prop psql -U postgres -v ON_ERROR_STOP=1 < supabase/tests/verify_rls.sql
```

- **Never** run `db reset --linked`: it wipes the shared database.
- The test always ends with the error "Resultados RLS", which is expected. It passes if that error appears with no `FAIL` lines. Any other error means it stopped early.
- If the app changed, run `npx tsc --noEmit` and `npm run lint` from `app/`. Errors about types that don't exist yet are resolved in step 6; mention them.

If the local environment isn't available, don't test against the shared database. State clearly that the migration **has not been run**.

## 6. Hand over

Update the README if the access model changed, then stop. Summarize:

- the files created and the final permission table;
- what was tested, with its result, and what wasn't;
- decisions the issue didn't define;
- a proposed commit message in the README format.

`db push` and every git action need explicit permission each time. The order is always **merge first, push second**: never push a migration whose PR hasn't been merged into `develop`. Once it is merged and the user authorizes the push:

1. Check that the branch is an up-to-date `develop` that contains the migration, and that nobody else is applying migrations.
2. Run `npx supabase migration list`. If the database has a migration that is missing locally, stop. If the new one is dated before the last one applied, don't use `--include-all` without asking.
3. Apply it with `npx supabase db push`.
4. Regenerate the types from the PowerShell tool into a temporary file. PowerShell's own `>` changes the encoding, and authentication can fail in Git Bash:

   ```powershell
   cmd /c "npx supabase gen types typescript --linked > <temp-folder>\database.ts 2>nul"
   ```

5. Compare it with `app/src/types/database.ts` (`diff --strip-trailing-cr`). If it contains only the expected changes, replace the file and run `tsc` and lint.
6. Ask the user to run `verify_rls.sql` in the SQL Editor.
