---
name: db-migration
description: Use when someone asks to create, change or review a Supabase migration, add a table, column or enum value, write an RLS policy, function, trigger or cron job, or fix database permissions. Also use it when a task or issue changes the schema without saying "migration", and when reviewing a PR that contains one.
argument-hint: "[issue number, schema change, or PR to review]"
disable-model-invocation: true
---

# Prop migrations

The schema rules are in `CLAUDE.md` and the access model is in `docs/database.md`. This skill adds the order of work and the mistakes those rules don't prevent on their own.

**Request:** $ARGUMENTS

If the request is empty, take it from the conversation, or ask which change is needed. Run every command from the repository root unless a step says otherwise.

**To review someone else's migration:** use steps 2 to 5 as a checklist, don't edit anything, and report with [templates/review.md](templates/review.md).

## 1. Understand the change

1. Read the issue (`gh issue view <n>`) and the sections of `docs/database.md` and `docs/domain-rules.md` it touches. If it depends on a table or function that doesn't exist yet, say so before continuing.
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

Before writing any SQL, read [references/sql-mistakes.md](references/sql-mistakes.md). It covers functions, policies, grants, enums, existing data and concurrency.

If the migration creates or changes anything the ticket agent uses, also read [references/agent-rules.md](references/agent-rules.md).

## 3. Update the app for new codes

If the migration adds an error code, an `event_code`, a notification code or an enum value that users see, follow [references/app-codes.md](references/app-codes.md). Otherwise skip this step.

## 4. Add RLS test cases

If the migration changes tables, policies, grants or functions, add cases to `supabase/tests/verify_rls.sql` by following [references/rls-tests.md](references/rls-tests.md). Cover the permission table from step 1, especially what must be denied.

## 5. Test locally

Requires Docker running and a `supabase/seed.sql` that creates the test accounts.

```bash
npx supabase start
npx supabase db reset --local
docker exec -i supabase_db_prop psql -U postgres -v ON_ERROR_STOP=1 < supabase/tests/verify_rls.sql
```

- **Never** run `db reset` with `--linked` or `--db-url`: it wipes the shared database. A hook ([scripts/block-remote-reset.mjs](scripts/block-remote-reset.mjs)) registered in `.claude/settings.json` blocks it in every session; don't work around it.
- The test always ends with the error "Resultados RLS", which is expected. It passes if that error appears with no `FAIL` lines. Any other error means it stopped early.
- If the app changed, run `npx tsc --noEmit` and `npm run lint` from `app/`. Errors about types that don't exist yet are resolved in step 6; mention them.

If the local environment isn't available, don't test against the shared database. State clearly that the migration **has not been run**.

## 6. Hand over

Update `docs/database.md` if the access model changed, then stop and report with [templates/handover.md](templates/handover.md). Leave out empty sections, except **Tested**.

`db push` and every git action need explicit permission each time. The order is always **merge first, push second**: never push a migration whose PR hasn't been merged into `develop`. Once it is merged and the user authorizes the push, follow [references/apply-after-merge.md](references/apply-after-merge.md).
