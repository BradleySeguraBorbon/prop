# Project settings

To use these skills in another project, rewrite this file. Names must match GitHub exactly.

| Setting | Value |
|---|---|
| Repository | `BradleySeguraBorbon/prop` |
| Board | "Prop Agent Project", owner `BradleySeguraBorbon`, number `1` |
| Integration branch | `develop` |
| Default branch | `main` |

## People

| Person | Login |
|---|---|
| Bradley | `BradleySeguraBorbon` |
| Sebastián | `SebaVZ` |

The person who isn't assigned to an issue reviews its pull request.

## Board fields

| Field | Values |
|---|---|
| Status | `Backlog`, `Ready`, `In progress`, `In review`, `Done` |
| Priority | `P0` blocks other work, `P1` must-have, `P2` nice-to-have |
| Size | `XS`, `S`, `M`, `L`, `XL` |
| Start date, Target date | `YYYY-MM-DD` |

## Labels

Use only these for project work: `agent`, `app`, `api`, `database`, `devops`, `docs`, `security`, `testing`.

## Milestones

`M0. Technical Foundation`, `M1. Agent Core`, `M2. Propik Integration`, `M3. App and Follow-up`, `M4. Quality and Pilot`. Read their due dates from GitHub.

## How closing works here

- Pull requests merge into `develop`, which is not the default branch. `Closes #n` therefore doesn't close the issue on that merge, so it has to be closed afterwards.
- The board closes an issue when its card moves to `Done`, and moves the card to `Done` when the issue is closed. Treat either action as closing the issue.
- Other automations may also move cards, for example when a pull request is linked. Check the status after such an event instead of assuming it.

## Pending drafts

`docs/agent/issues-draft.md` holds drafts for issues whose GitHub description is still empty. They still need the user's approval and converting to [issue-format.md](issue-format.md). `NEW-xx` entries don't have an issue yet. Once a draft is applied, GitHub is the source of truth. Remove this section when the file is deleted.
