# Development workflow

How to take work from an idea to merged code with the project's Claude Code skills, which live in `.claude/skills/`. For a visual version, open [development-workflow.html](development-workflow.html) in a browser.

**In short:** type `/work-issue 16`, approve the plan, and approve each step until the pull request is open. The other developer reviews it on GitHub.

## The whole flow

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#1a1a1a", "primaryBorderColor": "#8c8c8c", "lineColor": "#8c8c8c", "edgeLabelBackground": "#ffffff", "tertiaryTextColor": "#1a1a1a"}}}%%
flowchart TD
    define["Define the issues"] --> issue["Record them on GitHub"]
    issue --> plan["Approve the plan"]
    plan --> build["Build"]
    build --> verify["Verify"]
    verify --> review["Review"]
    review --> security["Security review"]
    security --> submit["Approve commits, push and PR"]
    submit --> merge["Other developer merges"]
    merge --> done["Close the issue"]

    verify -. fails .-> build
    review -. problems .-> build
    security -. risks .-> build
    merge -. changes requested .-> build

    classDef person fill:#0a6f7a,stroke:#0a6f7a,color:#ffffff
    class plan,submit,merge person
    style define stroke-dasharray:4 4
```

Filled steps need a person. The dashed one has no skill yet: until `define-issues` exists, issues are defined by hand and recorded with `track-issues`.

## Before the first time

1. Pull `develop`, which brings the skills. If Claude Code was already open, start a new session.
2. Sign in to GitHub with access to the board: `gh auth login`, then `gh auth refresh -s project`.
3. Have `api/.env` and `app/.env` ready, as [setup.md](setup.md) explains.
4. Optional: create `api/.env.test.local` so signed-in API calls can be tested. Git ignores it. Without it, those checks are left for you to do.

   ```
   TEST_USER_EMAIL=<a test account from docs/test-data.md>
   TEST_USER_PASSWORD=<its password>
   ```

## Step by step

| Step | You | Claude | Issue status |
|---|---|---|---|
| 1. Choose | Type `/work-issue 16`, or ask "what should I work on next?" | Checks that the issue is defined, yours and not blocked | Ready |
| 2. Plan | **Approve or correct the plan** | Reads the code and shows the approach, files, risks and how each criterion will be proven | Ready |
| 3. Start | **Approve the branch and the status** | Creates the branch from `develop` | In progress |
| 4. Build | Answer if the plan has to change | Writes the code and tests in small parts | In progress |
| 5. Verify | Do the checks only a person can do, such as looking at a screen | Runs the checks and fixes what fails | In progress |
| 6. Review | Nothing | Runs `/code-review`, fixes the real problems and verifies again | In progress |
| 7. Security | Decide if a risk can't be fixed within the issue | Runs `/security-review` and checks the project's own risks, fixes what it finds and verifies again | In progress |
| 8. Submit | **Approve the commits, the push and the pull request, one at a time** | Prepares each one and checks for secrets | In review |
| 9. Merge | The other developer reviews and merges on GitHub | Nothing: it never merges | In review |
| 10. Close | Say "#16 was merged" and **approve the changes** | Checks every criterion, then proposes closing it and what it unblocks | Done |

To pick up unfinished work, say "continue with #16". Claude looks at the branch, the pull request and the board to see where it was.

## Automatic checks

Every pull request to `develop` or `main` runs [ci.yml](../.github/workflows/ci.yml):

| Check | What runs |
|---|---|
| API | Type check, tests (Vitest), build and `npm audit` |
| App | Type check, lint and the audit |
| Secret scan | Gitleaks over the whole history, with the rules in [.gitleaks.toml](../.gitleaks.toml) |

Both audits fail on high or critical vulnerabilities in production dependencies. The app accepts a few that need a major upgrade: they are listed with their reason in [audit.mjs](../.github/scripts/audit.mjs). Adding one is accepting a risk, so it is decided by a person.

## When the schema changes

A migration is merged before it is applied, so the issue needs two pull requests:

```mermaid
%%{init: {"theme": "base", "themeVariables": {"primaryColor": "#ffffff", "primaryTextColor": "#1a1a1a", "primaryBorderColor": "#8c8c8c", "lineColor": "#8c8c8c", "edgeLabelBackground": "#ffffff", "tertiaryTextColor": "#1a1a1a"}}}%%
flowchart LR
    type["Type /db-migration"] --> pr1["Merge the migration PR"]
    pr1 --> push["Run db push"]
    push --> code["Continue the code"]
    code --> pr2["Second PR"]

    classDef person fill:#0a6f7a,stroke:#0a6f7a,color:#ffffff
    class type,pr1,push person
```

1. `work-issue` pauses and asks you to type `/db-migration <issue>`.
2. The migration goes in its own pull request, and the other developer merges it.
3. One person applies it with `npx supabase db push` from an updated `develop`, and the types are regenerated.
4. Say that it is applied. The code continues on a new branch, with the second pull request.

## When releasing a version

Merging `develop` into `main` deploys the API, so everything new is reviewed together first. Say "prepare the release":

1. Claude runs all the checks, a security review of the whole release, the search for exposed keys and `npm audit`.
2. You confirm that the migrations are applied and that any new variables are set on Render.
3. A leaked key or a serious vulnerability stops the release. Only a person can accept a smaller risk, and the pull request says so.
4. You approve the pull request, and the other developer merges it.

## Which skill to use

`work-issue` uses the others for you, except `/db-migration`. Each one also works alone.

| I want to | Say | Skill |
|---|---|---|
| Turn an idea into issues | "I need tenants to be able to…" | `define-issues` (not built yet) |
| Create, update or ask about issues | "What is blocked?", "Move #16 to in progress" | `track-issues` |
| Work on an issue | `/work-issue 16` | `work-issue` |
| Change the database schema | `/db-migration 39`, which only works when typed | `db-migration` |
| Know if something works | "Check my changes" | `verify-changes` |
| Commit, push or open a pull request | "Commit this", "Open the PR" | `submit-changes` |
| Release a version | "Prepare the release" | `submit-changes` |
| Create or improve a skill | "Improve the work-issue skill" | `skill-builder` |

## What Claude never does

- Change code before the plan is approved.
- Commit, push, open a pull request or change GitHub issues without asking.
- Merge, force-push or delete branches.
- Mark a criterion as met without evidence.
- Accept a security risk on its own.

If a skill gets something wrong, ask Claude to fix the skill itself, so it doesn't happen to the other developer.
