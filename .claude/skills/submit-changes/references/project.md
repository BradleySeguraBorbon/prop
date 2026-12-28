# Project settings

To use this skill in another project, rewrite this file. The repository, people, logins, and integration and default branches are in [track-issues](../../track-issues/references/project.md), so they aren't repeated here.

## Branches

`<type>/<short-description>`, in lowercase with hyphens: `feat/google-oauth`, `fix/ticket-photos`. Start from the integration branch.

## Commits

```
type (where): title

- Descriptive point
- Another point
```

- **Type:** `feat`, `fix`, `docs`, `refactor`, `test` or `chore`.
- **Where:** the part of the project, such as `app`, `api`, `db`, `tickets`, `skills`. Several are separated by commas: `feat (api, app): add AI search`. Leave it out if it adds nothing.
- **Title:** English, imperative, lowercase first word, no final period, about 72 characters at most.
- **Points:** what changed and why, not a list of files. A small commit can have only the title.
- No attribution lines, such as `Co-Authored-By` or "Generated with", in commits or pull requests.

A new migration goes in the same commit as the code that depends on it only if neither works alone.

## Pull requests

- Title in the commit format. The base is the integration branch.
- The reviewer is the other person. Find out who is working with `gh api user --jq .login`. Asking for a review notifies them.
- Refer to the issue as `Issue: #<n>`. Don't use `Closes`, `Fixes` or `Resolves`: the issue is closed by `track-issues` once its criteria are met.
- A release (integration branch into the default branch) is a separate decision, because it deploys the API. Do it only if the user asks for a release, and follow [release.md](release.md).

## Migrations

If the pull request adds files in `supabase/migrations/`, the description names each one and says: "Pending: after merging, one person runs `npx supabase db push` from an updated `develop`." Never run it from this skill. Also say whether the app or API fails until it is applied.
