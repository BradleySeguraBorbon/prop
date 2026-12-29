# Domain rules

How tickets, notifications and paid plans work. Who can access each row is in [database.md](database.md).

## Tickets

- A ticket's status isn't changed with a direct `update`: a row is inserted in `ticket_updates` with `new_status`, and a trigger updates the ticket and records the event in the audit log. A direct `update` would leave the change without an author or a trace.
- `ticket_attachments` stores the images of the report and the replies, with the bucket path in `storage_path`, not a public URL.
- A new ticket is assigned automatically to the manager marked as `is_default` for its property. If there is none, it stays unassigned.
- Each ticket has a sequential `number` within its contract (#1, #2…), set by the `tickets_set_number` trigger. The client can't set or change it: the column grants don't include it.
- In the app, reassigning a ticket requires `contrato` as well as `tickets` (owner and co-administrator). The possible assignees come from `ticket_assignees(contract)`, because RLS doesn't let a manager see other people's assignments.
- Maximum lengths: 60 characters for the title, and 280 for the description and messages (`check` constraints in the database).

## Notifications

They appear inside the app only, without push. Like the audit log, they store `code` + `data` and the app builds the text; `title` and `body` remain only for older rows.

- **`security definer` triggers create them**, never the client, through `notify()`, which leaves out the author of the action (`auth.uid()`). `contract_property_members(contract, permission)` returns the owner and the active managers with that permission.
- **Who is notified of what:**
  - from the audit log: ticket created (owner, managers with `tickets`, and tenant), assigned (assignee), progress or reply (reporter, assignee and owner); payment reported (those with `pagos`), payment confirmed, returned to pending or late (tenant); contract finished or cancelled (both parties) and edited (tenant);
  - contract requests: received and cancelled (tenant), accepted or rejected (sender);
  - managers: invitation (manager) and its answer (owner);
  - reviews: received (recipient), without its content.
- **They last 7 days.** The read policy hides expired ones, and the `purge-old-notifications` job in `pg_cron` deletes them every day at 3:00 a.m. Costa Rica time. The permanent history is the audit log.
- A new code needs its translation in the app (`features/notifications`).

## Plans and paid access

Publishing properties is free. The paid part (contracts, payments, tickets, audit log and managers) requires a plan, and the price depends on how many properties are managed:

| Plan | Properties | Monthly | Yearly | Additional unit |
|---|---|---|---|---|
| Básico | 1 | ₡4,900 | ₡49,000 | Not available |
| Pro | 3 | ₡9,900 | ₡99,000 | Not available |
| Max | 6 | ₡16,900 | ₡169,000 | ₡2,500/month or ₡25,000/year |

- **What is managed.** The owner chooses which properties to include (`properties.is_managed`), and can have more properties created or published than the plan covers.
- **Limit.** The `properties_check_unit_limit` trigger prevents including more properties than the plan's units plus the additional ones purchased (`subscriptions.extra_units`). Removing one is always allowed.
- **Validity.** A subscription is valid if it is `activa` and expired less than 7 days ago (grace period). This is defined only in `owner_active_units`.
- **Blocking.** It applies per property and only to writes. If a property isn't included or its plan isn't valid, nobody creates or edits anything in its paid part: not the owner, the managers or the tenant. Everything that exists can still be read; it is frozen, not lost.
  - It is implemented with `restrictive` policies, which add to the existing ones without changing them, and with `is_property_active` inside `report_payment`.
- **No status changes on expiry.** When a subscription expires, nobody removes its properties; on renewal, the same ones become active again.
- **Reviews.** They aren't blocked, so an owner can't avoid a negative review by letting the plan expire.
- **Two separate questions.** This check is separate from `has_property_permission`: one answers who you are; the other, whether the property is paid for.

### Buying a plan

The client never sends the amount:

1. The app calls `POST /checkout` on the API with the plan, the additional units and the method (`tarjeta` or `sinpe_movil`).
2. The API calls `create_checkout` with the owner's JWT. It checks the plan, that it accepts additional units and that it covers what is already managed (`PLAN_BELOW_MANAGED`), and records a pending `transactions` row with `plan_id`, `extra_units` and the amount.
3. The gateway (`PaymentGateway`) creates the charge and returns where to pay it. The gateway collects the card details, not Propik. Version 1.0 uses the **demo gateway** (`PAYMENT_GATEWAY=demo`): it calls `complete_checkout` immediately and returns `prop://plans`, so the app goes back to Plans with the plan active, without step 4.
4. After the payment, the gateway calls `POST /webhooks/payments`, which calls `complete_checkout` (only `service_role`, idempotent). It marks the transaction as `completado` or `fallido` and, if paid, creates the subscription.

- **Renewing the same plan** adds the period to the end of the current one. **Changing plans** cancels the current one and starts today, without proration.
- `create_checkout` and `complete_checkout` don't go through the `is_property_active` policies: they write to the charge, not to the paid part.
