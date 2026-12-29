# Database

Supabase (PostgreSQL) holds the data and enforces who can see and change it. This document covers the access model, schema changes, the audit log, the RLS policies and storage. The rules of each feature are in [domain-rules.md](domain-rules.md).

Table values such as roles, statuses and permissions are in Spanish in the schema, so they appear here as they are stored.

## Access model

Each account chooses **a single role** when it registers (`users.role`): `propietario` (owner), `inquilino` (tenant) or `gestor` (manager). It can't be changed later; using another role requires another account.

A manager looks after properties that belong to someone else, such as a maintenance worker or a condominium co-administrator. Their access doesn't come from the role, but from an assignment **per property**:

- `property_manager_roles` is the catalog of sub-roles, each with a `permissions` array. Today there are `mantenimiento` (`{tickets}`) and `coadministrador` (`{tickets,contrato,pagos}`).
- `property_managers` assigns a manager to a property with a sub-role, a `status` (`pendiente`, `activo`, `rechazado`, `revocado`) and an `is_default` flag that marks who receives new tickets for that property.
- `has_property_permission(property_id, permission)` resolves all access control: it returns true if the user is the owner, or an active manager whose sub-role includes that permission.

**Adding an access level means inserting a row in the catalog, not changing the schema or the policies.** For that reason, no policy should compare against `owner_id` directly when it is checking a permission; it must call the function.

## Schema changes

Everyone works on one shared Supabase project. The schema is versioned with migration files in `supabase/migrations/` and is never edited from the dashboard.

### Create a schema change

```bash
npx supabase migration new <descriptive_name>
```

This creates an empty SQL file with a timestamp. Write the SQL there, commit it and open a pull request. **Merge first, apply afterwards:** once the pull request is in `develop`, one person at a time updates their `develop` branch and runs:

```bash
npx supabase db push
```

The other collaborator only needs `git pull`, because the shared database already has the change.

`db push` keeps a record of the applied migrations, so running it twice doesn't duplicate anything.

### Considerations

- **RLS is enabled on every table.** A table without policies is completely closed and returns no data to the client. Every new table must include `alter table ... enable row level security` in its migration.
- **Enums are extended, not edited.** Adding a value is `alter type ... add value 'new'`. If the same migration also inserts a row that uses the new value, split it into two files: PostgreSQL doesn't allow using an enum value in the transaction that created it.
- **After adding an enum value, check the triggers that use it in a `case`.** Several functions build the title of an audit log event from the status. A missing branch returns null and breaks the `insert`, because `contract_events.title` is `not null`.
- **Status fields use enums, not `text`.** Keep that convention in new tables.

## Audit log

`contract_events` is the contract's timeline and is **immutable**: rows are never updated or deleted.

- Derived events (contracts, tickets, payments) are written by `security definer` triggers, which record `actor_id` from `auth.uid()`. When it is null, the app shows "System".
- Manual events are the ones the owner adds with "Add event", and the only ones stored with `event_type = 'evento'`. Their `occurred_on` is the day it happened or will happen (it can be in the future) and places the event on the contract's calendar; `created_at` is when it was recorded.
- **Any new action that must be recorded is implemented as a trigger, not written from the client.**

## RLS policies

The policies apply equally from the app and the API, because both use the user's JWT. `service_role` is used only where there is no user, such as the payment gateway webhook, or to complete a charge.

### Mechanisms

- **Helper functions.** Logic that crosses tables lives in `security definer` functions, which bypass RLS and avoid recursion between policies:
  - `is_property_member`, `can_view_property` and `can_view_user`;
  - `has_contract_permission`, `has_contract_property_permission` and `can_view_contract`;
  - `can_view_ticket`, `has_ticket_permission` and `user_role_of`;
  - `contract_review_counterpart`, `are_reviews_revealed` and `has_counterpart_reviewed`.

  They all build on `has_property_permission`.
- **Column grants.** RLS limits rows, not columns. Where users can edit their own row but not every field, the general `update` is revoked and granted only on the allowed columns:

  | Table | What it protects |
  |---|---|
  | `users` | `role` can't be changed |
  | `properties` | neither `owner_id` nor the featured flag |
  | `tickets` | neither status nor dates |
  | `notifications` | only `is_read` can be edited |

  A new editable column in these tables must be granted explicitly.
- **Guard triggers.** They cover what neither the policy nor the grant can distinguish:
  - a manager answering an invitation can change only its `status`;
  - a tenant can't change the priority or the assignee of their ticket.
- **Functions for partial actions.** A tenant's payment notice goes through `report_payment`, not an `update`.

### Users and catalog

- **Finding accounts.** Inviting a manager or creating a contract uses `find_user_by_email(email, role)`, which returns only basic data for exact matches.
- **Email.** It lives only in `auth.users`, with no copy in `public.users`. `get_user_emails(ids)` returns it for the users that `can_view_user` allows (the same visibility as the phone number) and omits the rest.
- **Public catalog.** Without a session (`anon`), anyone can see published properties, their photos, their location and the owner's profile.
- **Search.** `search_properties` filters the catalog by division (province, canton or district, including its children), price, type, capacity and map bounds. It is `security invoker` (RLS applies) and also requires `status = 'publicada'`, so owners don't see their own unpublished properties there. It returns the number of matches in `total_count`.
- **Saved properties.** Only their owner can see and change `user_saved_properties`. A saved property that is no longer published disappears from the list through RLS, although its row remains.
- **Invitations.** A manager with a pending invitation can see the property and its owner (`can_view_property` and `can_view_user`) to decide whether to accept. Their permissions still require the active assignment.

### Contracts

- **Contract requests.** Contracts aren't created directly: someone with `contrato` inserts a row in `contract_requests` with the terms, and the tenant accepts or rejects it with `respond_contract_request`.
  - On acceptance, the function creates the contract and cancels the tenant's other pending requests.
  - The sender can withdraw it with `cancel_contract_request`.
  - The table accepts no `update` or `delete` from the client.
  - A trigger requires the account to be a tenant, and neither the property nor the tenant to have an active contract. There is also at most one pending request per property.
  - Creating and accepting require an active plan; cancelling doesn't.
  - While it is pending, the tenant can see the property (even if unpublished), its owner and the sender; anyone with `contrato` can see the tenant.
- **Reactivation.** An ended contract returns to `activo` only through an accepted request: a `contract_requests` row with a `contract_id`. A guard trigger rejects a direct `update` (`CONTRACT_REACTIVATION_REQUIRES_REQUEST`).
- **It isn't a legal contract.** The app supports the process but doesn't replace the contract. Editing the terms therefore doesn't ask for the tenant's acceptance (it stays in the audit log); creating and reactivating do.
- **End of the contract.** `contracts.ended_at` is when it really ended (`end_date` is the planned date) and `review_deadline` is the limit for reviews, 14 days later. The `contracts_set_ended_at` trigger sets both when the contract is finished or cancelled and clears them on reactivation, overriding whatever the client sends.
- **Property status.** A trigger on `contracts` sets the property to `ocupada` when a contract is created or reactivated, and to `pausada` when it ends or is cancelled. The owner publishes it again by hand, because maintenance is usually needed after a tenant leaves.

### Payments

- **Installments.** The database generates the `payments` rows, one per month: when the contract is created, when it is reactivated (from today) and when its terms are edited (future pending ones are recalculated). Without an end date, `ensure_contract_payments` keeps 12 months ahead; the app calls it when opening the contract or its payments. Ending the contract deletes the future pending ones.
- **Reading payments.** Only the tenant and those with `pagos` (`has_contract_permission`). A maintenance manager can see the contract, but not its payments.

### Reviews

The tenant and the owner of a `finalizado` contract review each other once. Managers neither write nor see reviews. Reviews accept no `update` or `delete`.

- **Mutual reveal.** Authors always see their own review. The other one (and reading by role) is visible only when both parties have sent theirs or the deadline has passed (`are_reviews_revealed`).
- `has_counterpart_reviewed` tells one party whether the other has sent theirs, without revealing anything.
- The `check_review` trigger requires a finished contract (`CONTRACT_NOT_ENDED`) and an open deadline (`REVIEW_WINDOW_CLOSED`). The policy requires the recipient to be the other party (`contract_review_counterpart`, which compares with `owner_id` on purpose: it refers to the person, not to a permission).
- The comment is optional, up to 280 characters.

## Storage

Two buckets are public for reading, with writes restricted by policies:

- `property-photos/{property_id}/{file}`: each photo has a thumbnail, `{file}-thumb.jpg` (about 480 px), which is what lists download. The `property_photos` table stores only the URL of the original.
- `profile-photos/{user_id}/{file}`: each photo gets a new name, so the cache doesn't show the previous one, and the previous one is deleted. Users can delete only in their own folder.

One is private and serves its content through signed URLs:

- `ticket-attachments/{ticket_id}/{file}`

Keep this folder structure: the access policies check permissions by reading the first segment of the path.
