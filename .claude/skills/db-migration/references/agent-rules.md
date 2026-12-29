# Migrations for the ticket agent

- Agent functions receive the run ID and derive the ticket and property from it. They never accept a ticket, property or owner as a parameter, so the model can't request another account's data.
- They also check that the caller is the agent's account and that the run is in a state that allows the action.
- The agent has no direct table access and doesn't use `service_role`.
- Reasoning never goes in `contract_events` or notifications, because tenants can read them.
- An approved action runs with the approver's permissions.
- Changes made by the agent itself don't queue new runs.
