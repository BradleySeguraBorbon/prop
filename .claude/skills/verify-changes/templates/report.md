Leave out empty sections. Group checks that passed on one line, and quote only the lines that explain a failure.

```markdown
**Result: Ready | Waiting for you | Not ready | Nothing to verify**: <the reason in one sentence>

| Check | Result |
|---|---|
| <names of the checks that passed> | Passed |
| <check> | Failed: <cause, with a link to file:line> |
| <check> | Not run: <reason> |

**Criteria for #<n>**

| Criterion | Result | Evidence |
|---|---|---|
| <criterion> | Met / Not met / Needs you | <command, call or test, and what it returned> |

**What you need to check**
1. <exact steps, and what should happen>

**Already there before this change**
- <problem>
```
