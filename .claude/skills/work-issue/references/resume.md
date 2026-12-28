# Resuming an issue

Find out what already exists:

```bash
git status --short --branch
git branch --all --list "*<keyword from the title>*"
gh pr list --state all --search "<n>" --json number,title,state,headRefName,url,reviewDecision
```

If the work is on a branch other than the current one, ask before switching. Uncommitted changes may belong to something else, so ask about any you can't explain.

| What you find | Continue at |
|---|---|
| Nothing for this issue | Step 2, as new work |
| A branch or changes, but no plan in this conversation | Read the diff, then write a plan with what is done and what is left, and wait for approval |
| An approved plan in this conversation, with work left | Step 5 |
| All the code, not verified | Step 6 |
| Open pull request with changes requested | Read the comments, propose what to change, then step 5 |
| Open pull request with no comments | Nothing to build. Say that it is waiting for review |
| Merged pull request with open criteria | Say which are left. If it was only the migration, follow `schema-changes.md` |

Someone else may have pushed to the branch. Compare it with origin before adding work.
