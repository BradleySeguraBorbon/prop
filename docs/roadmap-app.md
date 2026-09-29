# Roadmap del cliente (app/)

Plan de trabajo del cliente Expo. Se marca cada etapa al terminarla. La guía de pantallas, rutas y permisos está en [app/README.md](../app/README.md).

Cada sección es una rama y un PR. Las etapas se numeran de forma continua entre secciones.

## Foundation (rama `feat/app-foundation`)

- [x] **Etapa 0 — Proyecto Expo.** SDK 57, Expo Router en `src/app`, alias `@/`, `.env.example`.
- [x] **Etapa 1 — Base compartida.**
  - Cliente de Supabase (`src/lib/supabase.ts`) y tipos generados (`src/types/database.ts`).
  - Tema a partir de `docs/mockups/prop-design-tokens.ts`, con las fuentes Plus Jakarta Sans e Inter.
  - i18n: `i18next`, `react-i18next` y `expo-localization`, con los namespaces `common` y `auth`.
  - Formularios con `react-hook-form` y `zod`.
  - Componentes de UI mínimos: `Screen`, `Button`, `TextField` y `SegmentedControl`.
- [x] **Etapa 2 — Sesión.**
  - `AuthProvider` y `useAuth()`: sesión y perfil con rol. Cerrar sesión va en el hook `useSignOut()`.
  - Splash nativo mientras cargan las fuentes y la sesión.
  - Guards de rutas: sin sesión → `(auth)`; con sesión → `(tabs)`.
  - Placeholder de inicio con el nombre, el rol y el botón de cerrar sesión.
- [x] **Etapa 3 — Pantallas de acceso** (mockups de `4. Login/`). Íconos: Tabler, importados uno por uno. "¿Olvidaste tu contraseña?" y Google quedan ocultos hasta sus bloques.
  - Bienvenida `(auth)/welcome`.
  - Login `(auth)/login`: correo y contraseña; los errores de Supabase se traducen.
  - Registro `(auth)/register`: rol inquilino, propietario o gestor; teléfono +506; confirmación de correo.
  - Migración `handle_new_user_phone`, para que el trigger guarde el teléfono.

## Pestañas por rol e inicio (rama `feat/role-based-tabs`)

- [x] **Etapa 4 — Pestañas por rol y pantallas de inicio.**
  - Pestañas por rol en `(tabs)/_layout.tsx`, con `ActiveContractProvider` para saber si el inquilino tiene contrato activo.
  - Cuatro variantes de inicio en `features/home/` (propietario, gestor, inquilino con contrato, inquilino sin contrato), con datos reales y estados vacíos.
  - Próximo pago del inquilino calculado con `payment_day` (no depende de que existan filas en `payments`, que las genera la API).
  - Pagos atrasados: pendientes con `due_date` vencido cuentan como atrasados, además de los ya marcados `atrasado`.
  - Bitácora traducida por `event_code` en el namespace `contracts`.
  - Placeholders "Próximamente" para Propiedades, Contrato, Guardados, Notificaciones y Perfil; "Cerrar sesión" se movió al placeholder de Perfil.
  - Accesos sin pantalla todavía (Tickets, Historial, Planes, Publicar, Buscar, Mapa, Ver pagos) se ven pero no navegan. Agenda, que venía del mockup del gestor, se descartó y la reemplaza Tickets.

## Propiedades (rama `feat/properties`)

- [ ] **Etapa 5 — Panel de propiedades** `(tabs)/properties`: variante del propietario (las suyas) y del gestor (las asignadas).
- [ ] **Etapa 6 — Publicar y editar.** Publicar `properties/new` (gratis, sin plan) y editar `properties/[id]/edit` (solo el dueño). Conecta "Publicar" del inicio.
- [ ] **Etapa 7 — Detalle de gestión y gestores.** Variante de gestión de `properties/[id]` y `properties/[id]/managers`, con invitación por correo mediante `find_user_by_email`.

## Descubrimiento (rama `feat/discovery`)

- [ ] **Etapa 8 — Detalle público** en `properties/[id]` (misma ruta que el de gestión, con otra variante), para propiedades publicadas.
- [ ] **Etapa 9 — Búsqueda** `search`: una pantalla con selector entre lista y mapa; la búsqueda con IA va por la API. Conecta "Buscar" y "Mapa".
- [ ] **Etapa 10 — Guardados** `(tabs)/saved`.

## Contrato y pagos (rama `feat/contracts`)

- [ ] **Etapa 11 — Gestión de contrato** `contracts/[id]`, con los modales de editar detalles y agregar evento, y la pestaña Contrato del inquilino. Aviso "Esta propiedad no tiene un plan activo" en lugar del error de RLS.
- [ ] **Etapa 12 — Bitácora** `contracts/[id]/logbook`, reutilizando las traducciones por `event_code` del namespace `contracts`.
- [ ] **Etapa 13 — Seguimiento de pagos** `contracts/[id]/payments`: registrar, confirmar o rechazar con `pagos`; el inquilino solo avisa un pago (`report_payment`). Conecta "Ver pagos".

## Tickets (rama `feat/tickets`)

- [ ] **Etapa 14 — Lista de tickets** `contracts/[id]/tickets`, con variantes por rol y el filtro del gestor por los asignados a él.
  - Pantalla temporal de tickets asignados al gestor (entre propiedades): destino del acceso "Tickets" y del enlace "Tickets asignados" de su inicio.
- [ ] **Etapa 15 — Detalle de ticket** `contracts/[id]/tickets/[ticketId]` y sus modales: crear o editar, actualizar (dueño y coadministrador, o gestor de mantenimiento) y responder (inquilino). El estado solo cambia al publicar una actualización.

## Historial y reseñas (rama `feat/contract-history`)

- [ ] **Etapa 16 — Historial de contratos** `contracts/history`. Conecta "Historial".
- [ ] **Etapa 17 — Reseñas** `contracts/[id]/review` con revelación mutua: según los tokens de diseño, la reseña de la otra parte queda oculta hasta que ambas partes envíen la suya. La política RLS actual no lo hace, así que requiere una migración.

## Cuenta (rama `feat/account`)

- [ ] **Etapa 18 — Perfil** `(tabs)/profile` (reemplaza el placeholder, con "Cerrar sesión") y editar perfil `profile/edit`.
- [ ] **Etapa 19 — Ajustes** `settings`, con el idioma elegido guardado en el dispositivo. Hoy se usa el idioma del teléfono.
- [ ] **Etapa 20 — Notificaciones** `(tabs)/notifications`.

## Planes (rama `feat/plans`)

- [ ] **Etapa 21 — Planes y selección de propiedades.** Planes `plans` (Básico, Pro y Max) y `plans/properties`, que marca y desmarca `is_managed` hasta el límite del plan (sin mockup). Conecta "Planes".
- [ ] **Etapa 22 — Checkout** `checkout`: el pago va por la API; la pasarela está por definir.

## Recuperar contraseña y deep links (rama `feat/password-recovery`)

- [ ] **Etapa 23 — Recuperar contraseña:** deep link de la app, pantalla de nueva contraseña y "¿Olvidaste tu contraseña?" visible en el login.
- [ ] **Etapa 24 — Enlace de confirmación de correo:** hoy abre la "Site URL" de Supabase en el navegador (la cuenta sí queda confirmada). Con el deep link de la etapa 23, hacer que abra la app.

## Google OAuth (rama `feat/google-oauth`)

- [ ] **Etapa 25 — Inicio con Google:** development build (deja de servir Expo Go), botón de Google visible, elección de rol en el primer inicio y la función `set_initial_role`.

## Decisiones tomadas

- Registro con confirmación de correo.
- Google queda fuera de Foundation.
- Textos en `es`, con tuteo, y en `en`.
- Los accesos rápidos del inicio son genéricos y reemplazables: los de los mockups son solo una referencia inicial.
- Agenda (inicio del gestor) se descarta; en su lugar va un acceso a Tickets.