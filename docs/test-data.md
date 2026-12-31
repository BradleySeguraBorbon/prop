# Seed data and tests

## Catalogs

The real catalogs (`plans`, `property_manager_roles`, `admin_divisions`) are loaded by migrations.

`admin_divisions` is a generic catalog of territorial divisions per country (`country_code`, `level`, `code`, `name`, `parent_id`). In Costa Rica, levels 1, 2 and 3 are province, canton and district, with the official IGN codes. Adding a country means inserting its rows in a new migration; the app translates the name of each level. Each row in `locations` stores the chosen division in `admin_division_id` and keeps the text fields as a readable copy of the address.

## Test accounts

[seed_test_data.sql](../supabase/scripts/seed_test_data.sql) creates 5 accounts, a yearly Pro subscription for the owner and some locations in the Zona Sur region. It isn't a migration and must not reach a production database.

On a [local database](setup.md#local-supabase), `npx supabase db reset` runs it and the home screen scenario by itself, with the password from `supabase/seed.local.sql`.

Before running it in the SQL Editor, replace the `v_password` value with a password for the accounts. **Never commit that password**: share it through a secure channel. The script stops if it wasn't changed. It can be run again without duplicating data, and it doesn't change the password of accounts that already exist.

| Email | Role |
|---|---|
| `propietario@prop.test` | `propietario` (owner) |
| `inquilino@prop.test` | `inquilino` (tenant) |
| `buscador@prop.test` | `inquilino`, without a contract in any scenario |
| `mantenimiento@prop.test` | `gestor` (manager) |
| `coadmin@prop.test` | `gestor` (manager) |

## Home screen scenario

[seed_home_scenario.sql](../supabase/scripts/seed_home_scenario.sql) runs after the previous script. It creates properties, an active contract with payments (one late and one to confirm), two tickets and manager assignments, so that each account sees its home screen with data. The top of the file says what each account should see. The end has, commented out, the block to see a tenant without a contract and the cleanup.

## RLS test

[verify_rls.sql](../supabase/tests/verify_rls.sql) tests the access rules:

- Paste the whole file into the SQL Editor and run it.
- On a local database: `docker exec -i supabase_db_prop psql -U postgres -v ON_ERROR_STOP=1 < supabase/tests/verify_rls.sql` (Git Bash).
- It uses the test accounts, creates its own data and discards it at the end.
- The result appears as a final error, "Resultados RLS", with a `PASS` or `FAIL` for each case.
- Run it after every policy change.
