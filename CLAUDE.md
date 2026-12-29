# Prop

Project overview: [README.md](README.md). The access model, audit log, RLS and migration flow are in [docs/database.md](docs/database.md), and the rules for tickets, notifications and plans in [docs/domain-rules.md](docs/domain-rules.md). Read both before touching the schema.

The client's structure and conventions are in [docs/app/architecture.md](docs/app/architecture.md), and its screens, routes, mockups and permissions by role in [docs/app/screens.md](docs/app/screens.md). Read them before creating or changing screens.

Planned work and its progress are in the GitHub issues and board.

## Permissions

- **Never** run `npx supabase db push`, commits, pushes or any other action on the shared database or the remote repository without explicit permission. Creating migration files with `npx supabase migration new` is allowed.
- **Never** run git actions that change the state of the repository without explicit permission, not even local ones: creating, switching or deleting branches, commits, merges, rebases, stash, reset, file checkout, tags, etc. Only queries are allowed (`status`, `diff`, `log`, `show`, `branch` without arguments). If a task seems to need a new branch, ask first which branch to create it from (normally `develop`, which may have pull requests already merged).
- If a point of the app's design isn't clear, ask before implementing.

## Conventions

- File names (including migrations), RLS policies, SQL comments, commits and documentation: **in English**. Spanish comments in migrations that were already applied stay as they are.
- Text visible to the user: **always through i18n** (`es` by default, and `en`), never hardcoded. See "Languages" in [docs/app/architecture.md](docs/app/architecture.md).
- Commits use the format `type (where): title` with bullet points.
- Pull requests: title in English with the same format as commits (with squash merge it becomes the commit on `main`); description in English.
- Passwords, keys and real people's data never go in files, issues or commits. READMEs stay short, and technical detail goes in `docs/`.

## Skills

They are in `.claude/skills/<name>/`, with their references and scripts inside the same folder. They start on their own depending on the task or with `/<name>`, except the ones marked as manual.

| Skill | When it is used |
|---|---|
| `db-migration` | **Manual:** only the user starts it, with `/db-migration`. Create, change or review a migration or any part of the schema. If a task needs it, ask the user to run it before writing SQL |
| `work-issue` | Work on an issue from start to finish: approved plan, code, verification, review and pull request, using the other skills. It also suggests the next one |
| `track-issues` | Create and update GitHub issues and cards, or check progress. It is the only one that writes to them |
| `verify-changes` | Check that the changes work (types, lint, tests, translations and local API) and gather evidence for each criterion. It doesn't fix code |
| `submit-changes` | Create the branch, commits, push and pull request, asking for approval before each step. It never merges |
| `record-decision` | **Manual:** only the user starts it, with `/record-decision`. Register or edit a decision in `docs/decisions/`, asking for the content of each section |
| `skill-builder` | Create, improve or audit a skill. Always use it for that |

## Screen design

- Every screen or modal with a mockup is built from it (`docs/mockups/HTML`), without blindly reusing components from other screens. Follow the heading levels and patterns of the README at the end of `docs/mockups/prop-design-tokens.ts`.
- A screen without a mockup is discussed with the user before implementing it, following the style of its level.
- Colors, shadows and sizes come from the theme (`useTheme()` / `useStyles()`), never hardcoded or imported from `tokens.ts`.
- Warn before implementing patterns that cause problems on mobile, such as a scroll inside another scroll in the same direction, and suggest alternatives.

## Database

- The schema changes only through migrations, never from the dashboard. Don't edit migrations that were already applied: create a new one.
- Access by permission is checked with `has_property_permission` (and its derived functions), never by comparing `owner_id = auth.uid()` directly.
- Logic that crosses tables in policies goes in `security definer set search_path = public` functions, to avoid RLS recursion.
- In new policies and functions, use `(select auth.uid())`.
- RLS doesn't limit columns: if a role should edit only some fields, use column grants (`revoke` on the table + `grant` on columns) and, to distinguish between users of the same role, a guard trigger or an RPC function.
- Paid access: the plan check (`is_property_active`) is separate from `has_property_permission`, only on writes (`restrictive` insert/update policies) and never on reads. Every new table in the paid part needs it, and so does every `security definer` function that writes to it.
- The database never stores or raises sentences for the user. The audit log uses `event_code` + `event_data`. Errors are raised with an UPPERCASE code and their data in `detail` (JSON). Every new code needs its translation in the app.
- A trigger or function that reads other users' tables must be `security definer`; otherwise RLS blocks it.
- New functions: `revoke execute … from public, anon` and `grant … to authenticated` (and `anon` only if it serves the public catalog).
