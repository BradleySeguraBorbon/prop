# Writing RLS test cases

Add them before the final report block ("Reporte final"), using the `pg_temp.login` and `pg_temp.ok` helpers, with `reset role` after each user. Cover the permission table from step 1, especially what **must fail**:

- the unrelated user and the role without permission;
- writes without an active plan, while reads keep working;
- protected columns;
- for the agent, a run that belongs to another owner.

An `update` blocked by a policy's `using` raises no error, so check that `row_count = 0`. When there is an error, catch the expected one. With `when others`, a misspelled name also counts as a PASS:

```sql
begin
  insert into ...;
  perform pg_temp.ok('X. Tenant cannot create providers', false);
exception when insufficient_privilege then
  perform pg_temp.ok('X. Tenant cannot create providers', true);
end;
```

For a custom code, use `when raise_exception` and compare `sqlerrm` with the code.
