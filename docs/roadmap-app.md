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

- [x] **Etapa 5 — Panel de propiedades** `(tabs)/properties`: variante del propietario (las suyas) y del gestor (las asignadas).
  - El gestor responde ahí sus invitaciones pendientes (aceptar o rechazar); el pendiente "Invitaciones" de su inicio indica que se responden en Propiedades.
  - Migración `invited_manager_property_access`: el gestor con invitación pendiente ve la propiedad que lo invita, aunque no esté publicada.
  - Componentes compartidos nuevos en `components/ui`: `Badge`, `FilterTabs` y `Fab`.
- [x] **Etapa 6 — Publicar y editar.** Publicar `properties/new` (gratis, sin plan) y editar `properties/[id]/edit` (solo el dueño). Conecta "Publicar" del inicio.
  - Migración `admin_divisions`: catálogo genérico de divisiones territoriales por país, con la división oficial de Costa Rica (IGN). El formulario elige provincia, cantón y distrito de ahí.
  - Fotos comprimidas y redimensionadas antes de subirlas (`expo-image-picker` y `expo-image-manipulator`, hasta 1600 px de ancho), más una miniatura de 480 px que usan las listas.
  - Componentes compartidos nuevos: `Sheet` (hoja inferior), `SelectField`, `ChipSelect`, `Stepper` y `SwitchRow`.
  - "Seleccionar ubicación en mapa" queda oculto hasta la Etapa 9.
- [x] **Etapa 7 — Detalle de gestión y gestores.** Variante de gestión de `properties/[id]` y `properties/[id]/managers`, con invitación por correo mediante `find_user_by_email`.
  - Migración `user_emails`: `get_user_emails` devuelve el correo con la misma visibilidad que el perfil (`can_view_user`), como el teléfono.
  - Accesos del detalle que dependen de otras etapas se ven pero no navegan: gestionar y crear contrato (11), tickets (14) y bitácora (12).

## Preparación de Descubrimiento (en `develop`)

- [x] **API de Express** (`api/`): esqueleto en TypeScript con `/health`.
  - Autenticación con el token de Supabase (`requireAuth`, `getClaims`).
  - Validación con zod y errores `{ code, details }` con el mismo contrato que la base.
- [x] **Conexión de la app con la API:** `apiFetch` en `lib/api.ts`, con `EXPO_PUBLIC_API_URL`.
  - Los errores de la API se traducen con `translateError`.
  - Códigos nuevos: `UNAUTHORIZED`, `VALIDATION_FAILED`, `NOT_FOUND` y `NETWORK`.
- [x] **Mapas:** `react-native-maps`, envuelto en `MapView` y `MapMarker` de `components/ui`, con Costa Rica como región inicial.
- [ ] **Development build con clave propia de Google Maps.**
  - Problema: en Expo Go para Android el mapa sale gris y sin imágenes. Google rechaza la clave de Maps que trae Expo Go ([expo#49323](https://github.com/expo/expo/issues/49323), SDK 57, sin solución). En iOS, Expo Go usa Apple Maps y no tiene el problema.
  - Pasos:
    - crear un proyecto en Google Cloud con "Maps SDK for Android" y facturación registrada;
    - crear una clave restringida al paquete de Android y al SHA-1 del build;
    - agregar el plugin `react-native-maps` en `app.json` con `androidGoogleMapsApiKey` y fijar `android.package`;
    - compilar el development build (EAS o local) e instalarlo;
    - usar `provider={PROVIDER_GOOGLE}` en `MapView`.
  - Se adelanta el development build de la etapa 25. Desde ahí la app se prueba con ese build, no con Expo Go.
  - Verificar el mapa en Android antes de crear `feat/discovery`.

## Descubrimiento (rama `feat/discovery`)

- [ ] **Etapa 8 — Detalle público** en `properties/[id]` (misma ruta que el de gestión, con otra variante), para propiedades publicadas.
  - "Contactar propietario" abre un modal con los canales de contacto: WhatsApp (abre la app de WhatsApp con el teléfono) y correo (`get_user_emails`). La lista de canales es extensible.
- [ ] **Etapa 9 — Búsqueda** `search`: una pantalla con selector entre lista y mapa, con filtros. Conecta "Buscar" y "Mapa".
  - Muestra "Seleccionar ubicación en mapa" en el formulario de propiedad, para guardar las coordenadas.
  - La búsqueda con IA queda pendiente.
- [ ] **Etapa 10 — Guardados** `(tabs)/saved`.

## Contrato y pagos (rama `feat/contracts`)

- [ ] **Etapa 11 — Gestión de contrato** `contracts/[id]`, con los modales de editar detalles y agregar evento, y la pestaña Contrato del inquilino. Aviso "Esta propiedad no tiene un plan activo" en lugar del error de RLS.
  - Crear contrato desde el detalle de gestión de la propiedad (hoy no hay pantalla): se busca al inquilino por correo con `find_user_by_email(correo, 'inquilino')`.
  - Al crear o finalizar un contrato, la propiedad debe pasar a `ocupada` o volver a estar disponible. Hoy nada lo hace; el panel y el inicio leen ese estado. Va como trigger, según la regla de la base.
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
- El correo vive solo en `auth.users` y se lee con `get_user_emails`, con la misma visibilidad que el teléfono: el dueño de una propiedad publicada es contactable desde el catálogo.
- El inquilino contacta al dueño por fuera de la app (WhatsApp o correo); el contrato lo crea el dueño buscando al inquilino por correo.
- La API de Express solo hace lo que necesita secretos o servicios externos; lo demás va directo a Supabase con RLS. Usa la misma autenticación de Supabase. Por ahora corre local.
- Mapas con `react-native-maps` en lugar de `expo-maps`. Se eligió porque funcionaba en Expo Go, pero en Android el mapa no carga ahí (ver la preparación de Descubrimiento). Por eso se adelanta el development build.
- La búsqueda con IA queda pendiente, sin proveedor elegido.