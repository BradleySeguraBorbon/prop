# Issues that change the schema

A migration is merged before it is applied, and the code can't be checked against the database until it is applied. So the work has two pull requests:

1. **Migration.** Ask the user to run `/db-migration <n>`, explaining what the schema must allow and why. Wait for its handover. Submit only the migration with `submit-changes`. It must not break the code already in use.
2. **Pause.** People review and merge it, and one person applies it as `/db-migration` describes, which also updates the generated types. Leave the issue "In progress" and say exactly what you are waiting for.
3. **Code.** When the user confirms it is applied, check that the generated types contain the change. Then create a new branch from the updated integration branch and continue with step 5 of the skill.

Work that doesn't depend on the schema can go ahead during the pause, if the user agrees.

Show both parts in the plan. If the issue is only a migration, there is one pull request.
