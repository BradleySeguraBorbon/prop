# Applying a merged migration

Only after the PR is merged into `develop` and the user has authorized this push.

1. Check that the branch is an up-to-date `develop` that contains the migration, and that nobody else is applying migrations.
2. Run `npx supabase migration list`. If the database has a migration that is missing locally, stop. If the new one is dated before the last one applied, don't use `--include-all` without asking.
3. Apply it with `npx supabase db push`.
4. Regenerate the types from the PowerShell tool into a temporary file. PowerShell's own `>` changes the encoding, and authentication can fail in Git Bash:

   ```powershell
   cmd /c "npx supabase gen types typescript --linked > <temp-folder>\database.ts 2>nul"
   ```

5. Compare it with `app/src/types/database.ts` (`diff --strip-trailing-cr`). If it contains only the expected changes, replace the file and run `tsc` and lint.
6. Ask the user to run `verify_rls.sql` in the SQL Editor.
