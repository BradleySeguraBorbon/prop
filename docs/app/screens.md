# Screens

**Which screens exist, where they go and who can do what in each one.** The app's structure and conventions are in [architecture.md](architecture.md).

Permissions: `contrato`, `pagos` and `tickets` come from the manager's sub-role. The owner has all of them. "Manager" without a permission means any active manager of the property.

Mockups are in [docs/mockups/HTML](../mockups/HTML).

## Global and access

| Screen | Route | Mockup | Who |
|---|---|---|---|
| Welcome (splash) | `(auth)/welcome` | `4. Login/prop_splash` | Signed out. Sign in, create an account or use Google, with a language selector at the top (the last two aren't in the mockup) |
| Sign in | `(auth)/login` | `4. Login/prop_login` | Signed out. Email or Google |
| Register | `(auth)/register` | `4. Login/prop_registro` | Signed out. Role: tenant, owner or manager |
| Forgot password | `(auth)/forgot-password` | No mockup | Signed out. Asks for the email and sends the link; it always answers "check your email" |
| New password | `reset-password` | No mockup | Opens from the email link (`prop://reset-password?code=…`). It is outside the session guards: exchanging the code creates a recovery session |
| Account confirmed | `confirm-email` | No mockup | Opens from the registration email link (`prop://confirm-email?code=…`). It is outside the session guards. If the exchange works, it enters the app; if it fails (another device, or an expired or used link), the account is confirmed anyway and it leads to sign-in |
| Complete profile | `complete-profile` | No mockup: `4. Login/prop_registro` without email or password | Google account without a chosen role (`role_selected = false`). Role, first and last name (prefilled from Google) and phone, with `set_initial_role`. Shares `ProfileFields` with registration |
| Home | `(tabs)/index` | `0. Global/Home/*` (4 variants) | Everyone. Varies by role and active contract. At the top, the brand (logo and name) and the avatar, which opens Profile. A tenant without a contract sees their latest contract request at the top, with a link to the others in Notifications |
| Notifications | `(tabs)/notifications` | `0. Global/prop_notificaciones` | Everyone. The last 7 days, grouped into today and this week; tapping one marks it as read and opens its screen. Management invitations are answered there. The tab, the home screens and the panel's bell show the unread count |

## Discovery

| Screen | Route | Mockup | Who |
|---|---|---|---|
| Search (list and map) | `search` | `prop_busqueda`, `prop_busqueda_mapa` | Tenant. One screen with a list and map selector; `?view=map` opens the map. Filters and map use `search_properties`. The AI text search is always visible at the top (no mockup): the API interprets the text and the resulting filters replace the current ones; "near a place" adds a removable chip with a 2 km radius. With any active filter, "Clear filters" returns to the initial state (no filters or text and, on the map, the whole country). Requires a session |
| Property detail | `properties/[id]` | `prop_detalle_propiedad` | Anyone, for published properties. "Contact owner" opens a modal with the contact channels (see below) |
| Saved | `(tabs)/saved` | `prop_lista_favoritos` | Tenant |

Contacting the owner: the app has no chat. The modal lists the owner's available channels, which today are WhatsApp (opens the WhatsApp app with their phone number) and email (read with `get_user_emails`). Each channel is an entry in a list, so adding another doesn't change the modal. A channel without data, such as an owner without a phone number, isn't shown.

## Properties

| Screen | Route | Mockup | Who |
|---|---|---|---|
| Property panel | `(tabs)/properties` | `prop_panel_propiedades`, `prop_panel_propiedades_gestor` | Owner: their own. Manager: the assigned ones, with pending invitations at the top to accept or reject |
| Detail (management) | `properties/[id]` | `prop_detalle_propiedad_propietario` | Owner and managers. Same route as the public detail, with another variant |
| Publish property | `properties/new` | `prop_publicar_propiedad_formulario` | Owner. Free, without a plan. Province, canton and district come from the `admin_divisions` catalog. The map goes first in Location (unlike the mockup): when the pin is placed and the address is empty, the map's address is suggested (`/geocode/reverse`); it never overwrites what was typed |
| Edit property | `properties/[id]/edit` | `prop_editar_propiedad` | Owner only |
| Manage managers | `properties/[id]/managers` | `prop_gestores_propiedad` + modal `prop_modal_asignar_gestor_propiedad` | Owner only. Invitation by email with `find_user_by_email` |

## Contract

These screens require a plan: see [Paid access](architecture.md#paid-access).

| Screen | Route | Mockup | Who |
|---|---|---|---|
| New contract request | `properties/[id]/contract-new` | No mockup | `contrato`. Finds the tenant by email with `find_user_by_email(email, 'inquilino')` (the tenant gives their email when contacting the owner) and proposes the terms. The contract is created when the tenant accepts. While it is pending, the management detail shows a compact card that leads to its detail |
| Contract request detail | `contracts/requests/[id]` | No mockup | Tenant: accept or reject. `contrato`: cancel. Shows the property, the sender and the terms |
| Contract management | `contracts/[id]`; for tenants, the `(tabs)/contract` tab | `prop_gestion_contrato_propietario`, `prop_gestion_contrato_inquilino` | View: tenant, owner and managers. Edit details (modal `prop_modal_editar_detalles_contrato`, without the status), add an event (modal `prop_modal_agregar_evento`, without the type selector) and the ⋮ menu to finish or reactivate: `contrato` |
| Reactivate contract | `contracts/[id]/reactivate` | No mockup | `contrato`. Sends a request to the same tenant with the terms; the contract becomes active again when they accept |
| Payment tracking | `contracts/[id]/payments` | `prop_seguimiento_pagos_propietario`, `prop_seguimiento_pagos_inquilino` | View: tenant and `pagos` (not the maintenance manager, who sees it locked in the contract). Confirm, reject or mark as paid: `pagos`. Tenant: only report a payment (`report_payment`) |
| Tickets | `contracts/[id]/tickets` | `prop_tickets_propietario`, `prop_tickets_inquilino`, `prop_tickets_gestor` | View and create: tenant and `tickets`. The owner filters by unassigned; the manager (co-administrators too), by those assigned to them. `?filter=mine` opens the list already filtered |
| Ticket detail | `contracts/[id]/tickets/[ticketId]` | `prop_detalle_ticket_propietario`, `prop_detalle_ticket_inquilino` | Same as the list (see below) |
| Logbook | `contracts/[id]/logbook` | `prop_bitacora` | View: everyone. Add an event: `contrato` |
| Reviews | `contracts/[id]/review` | `prop_resenas` | Tenant and owner of a finished contract, about each other, up to 14 days after it ends. The other person's review is visible when both have sent theirs or the deadline passes. Managers see the box locked. From the tenant home screens, "Reviews" leads to the history, which marks the pending ones |
| Contract history | `contracts/history` | `prop_historial_contratos_propietario`, `prop_historial_contratos_inquilino` | Owner, tenant and manager |

Actions in the ticket detail (the status changes only by posting an update, never with a direct update):

| Action | Modal | Who |
|---|---|---|
| Create or edit a ticket (title, category, priority, description, photos) | `prop_modal_editar_ticket` | Create: tenant and `tickets`. Edit: `tickets`, or the tenant who reported it while it is open (without priority or assignee) |
| Update: status, assignee, date, message, photos | `prop_modal_actualizar_ticket_propietario` | Owner and co-administrator |
| Update: status, date, message, photos | `prop_modal_actualizar_ticket_gestor_mantenimiento` | Maintenance manager |
| Reply: message and photos | `prop_modal_actualizar_ticket_inquilino` | Tenant |

## Account and platform

| Screen | Route | Mockup | Who |
|---|---|---|---|
| Profile | `(tabs)/profile` | `prop_perfil` | Everyone. Metrics by role, contact details, "Edit profile" under the name, and a menu with Settings and "Sign out" |
| Edit profile | `profile/edit` | `prop_editar_perfil` | Everyone. Photo, first name, last name and phone; the email and role can't be changed |
| Settings | `settings` | `prop_ajustes` | Everyone. "My plan" (owner), language and sign out. It is the place for future preferences, such as dark mode |
| Plans | `plans` | `prop_planes_propietario` | Owner. Básico, Pro and Max with a monthly/yearly selector; shows the current subscription and leads to the property selection |
| Plan property selection | `plans/properties` | No mockup | Owner. Turns `is_managed` on and off, up to the plan's limit |
| Checkout | `checkout?planId=` | `prop_checkout` | Owner. Plan, additional properties (Max only), method and total. "Pay" calls `POST /checkout` on the API. With the demo gateway, the payment is approved instantly and the app returns to Plans with the plan active |

## Differences from the mockups

- **Plans**: the mockups compare "Free Básico vs Pro". The real plans are Básico, Pro and Max, all paid and based on the number of properties (see [domain-rules.md](../domain-rules.md#plans-and-paid-access)). Publishing is free and isn't a plan. Since they all include the same, the cards differ only in price and properties; the list of what is included appears once, below. "See the reviews other owners left about a tenant" was left out: reviews don't depend on the plan.
- **Checkout**: without the card fields (number, expiry, CVV and name). The gateway collects them, never the app or the API. "Renews automatically" isn't shown either: there is no recurring charge; a plan covers one period and is renewed by paying again.
- **Tenant plans** (`prop_planes_inquilino`): **discarded**. Tenants pay nothing for now, so they have no plan or checkout screens.
- **Register**: the role selector must include **manager**, besides tenant and owner. There are two registration mockups; the current one is in `4. Login/`.
- **Location in the property form**: the map goes first and, when the pin is placed, suggests the address if it is empty. The rest of the form is unchanged.
- **Panel and management detail**: the schema has no data for "views", "See statistics" or the property's rating, so they aren't shown. "Feature listing" is a paid option activated by the backend and isn't available.
- **Managers**: removing access deletes the assignment (always allowed, with or without a plan); getting it back requires a new invitation.
- **Plan property selection**: it has no mockup. It follows the style of the property panel.
- **Manager tickets**: the "Assigned tickets" link and the "Tickets" shortcut on their home screen have no screen of their own, because tickets belong to a contract. They lead to Properties with the "With tickets" filter (`?filter=withTickets`), and from each property, "Tickets" opens the list in "Assigned to me".
- **Home shortcuts**: the ones in the mockups are an initial reference, not a rule. They are generic and can be changed freely by editing the array that each home variant passes to `QuickActions`. The manager's "Agenda" shortcut was discarded because it had no screen, and "Tickets" replaces it.
- **Profile and settings**: the role can't be changed (the mockup suggests activating it through support; here another account is used). Changing the password, deleting the account, "Help and support" and currency (only CRC exists) are left out for now. Profile metrics vary by role instead of showing "Account status". The profile menu doesn't repeat "Edit profile" or "Notifications" (they already have the button under the name and the tab), and Settings doesn't repeat "Edit profile".
- **Home screens**: they have a brand row at the top (logo and "Propik") with the avatar, which isn't in the mockups.
- **Ticket detail**: the report, the assignee and the date go in a single card with a divider, instead of the mockup's two.
- **Avatars**: those of 40 px or more show the profile photo if there is one; very small ones (logbook, ticket assignee) use initials.
- **Notifications**: only inside the app and for 7 days, without push or an "Earlier" group. The counter updates when changing tabs and returning to the app, not in real time.
