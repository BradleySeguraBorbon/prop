-- Password of the test accounts in the LOCAL database.
-- Copy this file to seed.local.sql (ignored by git), replace CHANGE_ME and run `npx supabase db reset`.
-- seed_test_data.sql reads the table and drops it.
create table public.local_seed_password (password text not null);
insert into public.local_seed_password values ('CHANGE_ME');
