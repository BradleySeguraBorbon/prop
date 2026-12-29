# App architecture

How the mobile client is organized. The list of screens, routes and permissions is in [screens.md](screens.md). To run it, see [setup.md](../setup.md#app).

## Name

The app is called **Propik**. "Prop" is the project's code name (repository, folders, `slug`, `prop://` scheme). The commercial name is in what users see: `name` in `app.json`, the `com.propik.app` package and the i18n key `appName` (`common`), which translated texts insert with `$t(common:appName)`.

## Design sources

- **Mockups**: [docs/mockups/HTML](../mockups/HTML). Each file is a screen. They are the visual reference.
- **Design tokens**: [docs/mockups/prop-design-tokens.ts](../mockups/prop-design-tokens.ts). They are carried over to `src/theme/`.
- **If a mockup contradicts the schema or these documents, the schema and these documents win.** See [Differences from the mockups](screens.md#differences-from-the-mockups).

## Structure

```
src/
  app/              Routes (Expo Router). Thin screens only: they read parameters and compose features.
  features/<domain>/
    components/     Components of the domain, including role variants and modals
    hooks/          Queries and mutations of the domain
    api.ts          Access to Supabase or the Express API
  components/ui/    Shared visual components, without business logic
  lib/              Supabase client and utilities
  theme/            Design tokens
  types/            Types generated from the schema (supabase gen types)
```

Rules:

- **Routes, files and code in English; visible text always through i18n** (see [Languages](#languages-i18n)). For example, the route `contracts/[id]/logbook` shows `t('logbook.title')`, which is "Bitácora" or "Logbook".
- **Only routes go in `src/app/`.** Expo Router turns every file in that folder into a screen.
- **One route per screen, even if it changes with the role.** The route chooses which component to show.
- **Modals are components of their feature, not routes.**
- **The UI doesn't reimplement permissions.** It hides what the user can't do, but the real rule is in RLS. To know whether the user has a permission, call `has_property_permission` through RPC.

## Theme and components

The app has only a light mode today (`userInterfaceStyle: "light"`), but it is ready for a dark one:

- **Colors and shadows are read from the active theme**, with `useTheme()` or `useStyles(createStyles)`. They are never imported from `theme/tokens.ts`; ESLint prevents it outside `src/theme/`.
- **Radii, spacing and fonts are the same in both modes** and are imported directly from `@/theme`.
- **Styles that depend on the theme:**
  ```tsx
  const createStyles = ({ colors }: Theme) => StyleSheet.create({ card: { backgroundColor: colors.surface.card } });
  // inside the component:
  const styles = useStyles(createStyles);
  ```
- **To add dark mode**, follow the steps documented in `theme/ThemeProvider.tsx`. The screens don't change.

Component conventions:

- Components in `components/ui/` are imported from the barrel: `import { Button, Text } from '@/components/ui'`.
- **One file per component** while it is small. Above about 150 lines, it becomes a folder with `Component.tsx`, `Component.styles.ts` and `index.ts`.
- **One hook per action** in `features/<domain>/hooks/` (`useLogin`, `useRegister`, `useSignOut`). The screen only calls the hook and renders.
- **Safe area and keyboard:** every screen goes inside `Screen` and every modal inside `Sheet`; no screen calculates its own margins.
  - Screens with a color band at the top (contract management, property panel): `<Screen bleedTop>`. The band goes behind the status bar and adds `useSafeAreaInsets().top`; `Screen` covers the bottom edge and the keyboard.
  - Inside the tabs, the `bottom` edge is left out, because the tab bar already covers it.
  - On Android the app is edge to edge and `KeyboardAvoidingView` doesn't avoid the keyboard: `Screen` and `Sheet` use its height (`useKeyboardHeight`).
- **Icons:** Tabler Icons, the same ones as the mockups (`ti ti-eye` is `IconEye`). Each one is added in `components/ui/icons.ts` and imported from `@/components/ui`. ESLint prevents importing the whole package, which weighs several MB.
- **Forms:** `react-hook-form` + `zod`, with the schema in `features/<domain>/schemas.ts`. The schema's error messages are i18n keys (`'validation.required'`), which the screen translates with `useFieldError()` from `@/lib/forms`. Full example: `(auth)/register.tsx`.
- **Database and API errors:** translated with `translateError(error)` from `@/lib/errors`.
- **Express API:** called with `apiFetch(path, { method, query, body })` from `@/lib/api`, in the feature's `api.ts`.
  - It sends the Supabase session token and throws errors in the same shape as the database.
  - The URL comes from `EXPO_PUBLIC_API_URL`: on a phone it is the computer's IP address, not `localhost` (see [Reach the API from a phone](../setup.md#reach-the-api-from-a-phone)).
  - It is used only for what the API solves (secrets or external services); everything else goes straight to Supabase.
- **Maps:** `MapView` and `MapMarker` from `@/components/ui`, with their own types (`LatLng`, `MapBounds`, `MapViewport`) that don't depend on the provider.
  - MapLibre implements them today with OpenFreeMap maps, without a key or cost. `EXPO_PUBLIC_MAP_STYLE_URL` changes the style.
  - ESLint prevents importing the library outside `components/ui/map/`. Moving to Google Maps means rewriting only that folder with the same interface.
  - Map movements arrive through `onViewportChange` (center, zoom and visible bounds), and the camera moves by ref (`moveTo` and `fitBounds`).
- **Session:** `useAuth()` from `features/auth/AuthProvider` returns `session` and `profile`, with the role. The guards in `src/app/_layout.tsx` redirect on sign-in and sign-out; no screen navigates by hand after login. A new Google account (`profile.role_selected = false`) sees only `complete-profile` until it completes its profile.

## Languages (i18n)

The languages are Spanish (`es`, the default) and English (`en`). The app uses `i18next` + `react-i18next` for translations and `expo-localization` to detect the phone's language. Users can change it in Settings, and the preference is stored on the device.

```
src/
  features/<domain>/i18n/es.json, en.json    ← each feature owns its texts
  lib/i18n/
    index.ts                                 ← configuration and explicit namespace registration
    common.es.json, common.en.json           ← only what 2 or more features share
```

Rules:

- **Spanish uses "tú"** ("Inicia sesión", "¿No tienes cuenta?"), even though the mockups use "vos".
- **No visible text is hardcoded**, including screen titles and error messages.
- **Every key exists in `es` and `en`.** Keys use `camelCase` and are grouped by screen, such as `tickets.detail.title`.
- **Namespaces are registered explicitly in `lib/i18n/index.ts`**, and their type in `lib/i18n/i18next.d.ts`. A new feature adds its line to both files. Keys are typed: one that doesn't exist fails the typecheck.
- **Enum values are never shown as they are.** Each one has its key: `payments.status.pendiente` is "Pendiente" in `es` and "Pending" in `en`.
- **Amounts and dates are formatted with `Intl` for the active language.** No format is written by hand.
- **The audit log is translated by code.** Each `event_code` is a key, such as `logbook.events.payment.paid` → "Pago registrado: {{month}}", completed with `event_data`. If the row has no code (manual events, or events older than the codes), its `title` is shown.
- **Database errors are translated by code.** `error.message` has the code (such as `PLAN_UNIT_LIMIT`) and `error.details` its data in JSON. They live in `common` under `errors.<CODE>`, and an unknown one shows a generic error.

## Navigation by role

The tabs change with `users.role` and, for tenants, with whether they have an active contract:

| Role | Tabs |
|---|---|
| Owner | Home · Properties · Notifications · Profile |
| Manager | Home · Properties · Notifications · Profile |
| Tenant with an active contract | Home · Contract · Notifications · Profile |
| Tenant without a contract | Home · Saved · Notifications · Profile |

Search opens from both tenant home screens (with and without a contract); it isn't a tab.

## Paid access

Contracts, payments, tickets, audit log and managers **can only be written** in properties where `is_property_active(property_id) = true`: the property is included in the plan and the owner has a valid subscription. Otherwise everything stays visible but read-only, and the app must explain it instead of showing the RLS error. This also applies to the tenant. Screens do it with `InactivePlanNotice` (`features/subscriptions`): it asks the owner to renew the plan, and tells tenants and managers that it depends on the owner. The rules are in [domain-rules.md](../domain-rules.md#plans-and-paid-access).
