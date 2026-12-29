# Release pull request

A pull request from the integration branch into the default branch. **Merging it deploys the API**, because Render deploys from `main`. Only prepare it when the user asks for a release.

1. Update and compare, after asking for approval to fetch: `git fetch origin`, then `git log --oneline origin/main..origin/develop`. The local integration branch must match origin and have no uncommitted code.
2. Run `verify-changes` with `run-checks.mjs --all`.
3. Run the security checks on everything that will be released:
   - `/security-review` from the integration branch. It compares with `origin/main`, which is the right scope here. Also check [the project's risks](../../work-issue/references/security-risks.md).
   - `node .claude/skills/submit-changes/scripts/check-files.mjs --range origin/main..origin/develop`
   - `npm audit --omit=dev` in `api/` and in `app/`.
4. Check what the deployment needs: migrations that must already be applied, and new variables in `api/.env.example` that must be set on Render. Ask the user to confirm them, and never ask for their values.
5. Show the results. A leaked key or a high or critical vulnerability stops the release. A leaked key must be replaced, because deleting it from the code isn't enough. Only the user can accept a risk, and the description then says which one and why.
6. Create the pull request as in step 5 of the skill, with `--base main --head develop`. The Testing section includes the security results.

If GitHub Actions already runs one of these checks on this pull request, use its result instead of repeating it. `/security-review` is still needed, because automatic scanners don't understand the project's access rules.
