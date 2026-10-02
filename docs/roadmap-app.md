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
  - "Seleccionar ubicación en mapa" quedó oculto hasta la Etapa 13.
- [x] **Etapa 7 — Detalle de gestión y gestores.** Variante de gestión de `properties/[id]` y `properties/[id]/managers`, con invitación por correo mediante `find_user_by_email`.
  - Migración `user_emails`: `get_user_emails` devuelve el correo con la misma visibilidad que el perfil (`can_view_user`), como el teléfono.
  - Accesos del detalle que dependen de otras etapas se ven pero no navegan: gestionar y crear contrato (15), tickets (18) y bitácora (16).

## Establecimiento de la API (en `develop`)

- [x] **Etapa 8 — API de Express** (`api/`): esqueleto en TypeScript con `/health`.
  - Autenticación con el token de Supabase (`requireAuth`, `getClaims`).
  - Validación con zod y errores `{ code, details }` con el mismo contrato que la base.
- [x] **Etapa 9 — Conexión de la app con la API:** `apiFetch` en `lib/api.ts`, con `EXPO_PUBLIC_API_URL`.
  - Los errores de la API se traducen con `translateError`.
  - Códigos nuevos: `UNAUTHORIZED`, `VALIDATION_FAILED`, `NOT_FOUND` y `NETWORK`.
- [x] **Etapa 10 — Mapas** con MapLibre (`@maplibre/maplibre-react-native`) y los mapas de OpenFreeMap: gratis, sin clave ni cuenta de facturación.
  - Interfaz propia en `components/ui/map/` (`MapView`, `MapMarker`, `LatLng`, `MapBounds`, `MapViewport`, `MapHandle`). Costa Rica es la vista inicial.
  - ESLint impide importar la librería fuera de esa carpeta. Pasar a Google Maps es reescribir solo esa carpeta con la misma interfaz, sin tocar las pantallas.
  - Antes se usó `react-native-maps`: en Expo Go para Android el mapa salía gris, porque Google rechaza la clave de Maps que trae Expo Go ([expo#49323](https://github.com/expo/expo/issues/49323)). Una clave propia exige una cuenta de facturación en Google Cloud, que no tenemos.
- [x] **Etapa 11 — Development build** (`expo-dev-client`), compilado localmente con `npx expo run:android`. MapLibre no está en Expo Go.
  - Paquete `com.prop.app` (Android) y bundle id `com.prop.app` (iOS).
  - Desde aquí la app se prueba con el development build, no con Expo Go. Se adelanta el que pedía la etapa 29.
  - Probado en un Android físico: el mapa, la cámara, los toques y la API funcionan. El build con EAS queda para más adelante.
  - En Android, MapLibre no entrega el toque de un marcador en dispositivos físicos ([#1018](https://github.com/maplibre/maplibre-react-native/issues/1018)). `MapView` lo detecta por su cuenta (`components/ui/map/markerPress.ts`).

## Descubrimiento (rama `feat/discovery`)

- [x] **Etapa 12 — Detalle público** en `properties/[id]` (misma ruta que el de gestión, con otra variante), para propiedades publicadas.
  - "Contactar propietario" abre un modal con los canales de contacto: WhatsApp (abre la app de WhatsApp con el teléfono) y correo (`get_user_emails`). La lista de canales es extensible (`features/discovery/contact.ts`).
  - Mapa pequeño de la ubicación (`LocationPreview`), también en el detalle de gestión y en el formulario.
  - Las fotos grandes muestran primero la miniatura en caché mientras baja la original.
- [x] **Etapa 13 — Búsqueda** `search`: una pantalla con selector entre lista y mapa, con filtros (zona, precio, tipo y capacidad). Conecta "Buscar" y "Mapa".
  - Migración `search_properties`: función RPC que busca en el catálogo (solo publicadas) por división, precio, tipo, capacidad y bordes del mapa. Migración `property_photos_index` para la primera foto de cada resultado.
  - Mapa con burbujas de precio y carrusel de tarjetas. Al moverlo se busca en la zona visible; al elegir una zona, se ajusta a ella.
  - "Seleccionar ubicación en mapa" en el formulario de propiedad: guarda solo las coordenadas.
- [x] **Etapa 14 — Guardados** `(tabs)/saved`, con filtros por tipo. El corazón aparece solo al inquilino, en el detalle, en la búsqueda y en Guardados (`features/discovery/saved.ts`).

## Contrato y pagos (rama `feat/contracts`)

- [x] **Etapa 15 — Gestión de contrato** `contracts/[id]`, con los modales de editar detalles y agregar evento, y la pestaña Contrato del inquilino. Aviso "Esta propiedad no tiene un plan activo" en lugar del error de RLS.
  - [x] **Parte 1 — Solicitud de contrato.**
    - Migración `contract_requests`: el dueño (o un gestor con `contrato`) envía una solicitud con los términos y el contrato se crea cuando el inquilino la acepta (`respond_contract_request`). Se puede cancelar mientras está pendiente (`cancel_contract_request`).
    - Pantalla `properties/[id]/contract-new`, a la que lleva "Crear contrato" del detalle de gestión. Busca al inquilino por correo y pide monto (prellenado con el precio), día de pago, inicio y fin opcional.
    - Detalle de solicitud `contracts/requests/[id]`: propiedad, quién la envió, términos y acciones según el rol (aceptar o rechazar el inquilino; cancelar quien tiene `contrato`).
    - El detalle de gestión muestra una tarjeta compacta de la solicitud pendiente que lleva a su detalle.
    - El inquilino sin contrato ve en su inicio solo la solicitud más reciente; si hay más, un enlace discreto lleva a Notificaciones (etapa 24). Al aceptar, las pestañas y el inicio pasan a la variante con contrato; su rol no cambia.
    - La búsqueda por correo se extrajo a `features/users` (`UserEmailSearch` y `useUserEmailSearch`), compartida con la invitación de gestores.
    - `DateField` en `components/ui`, con el selector de fechas de `@expo/ui`, que ya estaba en el development build.
    - Estado de la propiedad por trigger: `ocupada` al crearse el contrato y `pausada` al finalizar o cancelarse. El dueño la vuelve a publicar a mano, porque tras un desalojo suele hacer falta mantenimiento.
  - [x] **Parte 2 — Gestión** `contracts/[id]` y la pestaña Contrato del inquilino (misma vista, `ContractOverview`).
    - Encabezado con la contraparte, próximo pago y tickets abiertos; datos del contrato (solo lectura para el inquilino).
    - Calendario propio (`MonthCalendar`, sin dependencias): día de pago resaltado, puntos de tickets y eventos; al tocar un día se listan.
    - Editar detalles (sin el estado) y agregar evento (título, fecha y descripción, sin selector de tipo). Migración `contract_management`: `contract_events.occurred_on`.
    - Menú ⋮: finalizar (una sola acción; `cancelado` queda en el enum sin uso) y la propiedad pasa a `pausada`; reactivar envía una solicitud al inquilino (`contracts/[id]/reactivate`), que reutiliza `contract_requests` con `contract_id`. Un update directo a `activo` está bloqueado.
    - Aviso "no es un contrato legal" en la solicitud, su detalle y la edición.
    - "Gestionar contrato" y el acceso "Contrato" de los paneles navegan al contrato. Pagos, tickets, bitácora, reseñas e historial se ven pero navegan en sus etapas.
    - En iOS, `DateField` usa el selector compacto nativo, para no abrir una hoja dentro de otra.
- [ ] **Etapa 16 — Bitácora** `contracts/[id]/logbook`, reutilizando las traducciones por `event_code` del namespace `contracts`.
- [ ] **Etapa 17 — Seguimiento de pagos** `contracts/[id]/payments`: registrar, confirmar o rechazar con `pagos`; el inquilino solo avisa un pago (`report_payment`). Conecta "Ver pagos".

## Tickets (rama `feat/tickets`)

- [ ] **Etapa 18 — Lista de tickets** `contracts/[id]/tickets`, con variantes por rol y el filtro del gestor por los asignados a él.
  - Pantalla temporal de tickets asignados al gestor (entre propiedades): destino del acceso "Tickets" y del enlace "Tickets asignados" de su inicio.
- [ ] **Etapa 19 — Detalle de ticket** `contracts/[id]/tickets/[ticketId]` y sus modales: crear o editar, actualizar (dueño y coadministrador, o gestor de mantenimiento) y responder (inquilino). El estado solo cambia al publicar una actualización.

## Historial y reseñas (rama `feat/contract-history`)

- [ ] **Etapa 20 — Historial de contratos** `contracts/history`. Conecta "Historial".
- [ ] **Etapa 21 — Reseñas** `contracts/[id]/review` con revelación mutua: según los tokens de diseño, la reseña de la otra parte queda oculta hasta que ambas partes envíen la suya. La política RLS actual no lo hace, así que requiere una migración.

## Cuenta (rama `feat/account`)

- [ ] **Etapa 22 — Perfil** `(tabs)/profile` (reemplaza el placeholder, con "Cerrar sesión") y editar perfil `profile/edit`.
- [ ] **Etapa 23 — Ajustes** `settings`, con el idioma elegido guardado en el dispositivo. Hoy se usa el idioma del teléfono.
- [ ] **Etapa 24 — Notificaciones** `(tabs)/notifications`.

## Planes (rama `feat/plans`)

- [ ] **Etapa 25 — Planes y selección de propiedades.** Planes `plans` (Básico, Pro y Max) y `plans/properties`, que marca y desmarca `is_managed` hasta el límite del plan (sin mockup). Conecta "Planes".
- [ ] **Etapa 26 — Checkout** `checkout`: el pago va por la API; la pasarela está por definir.

## Recuperar contraseña y deep links (rama `feat/password-recovery`)

- [ ] **Etapa 27 — Recuperar contraseña:** deep link de la app, pantalla de nueva contraseña y "¿Olvidaste tu contraseña?" visible en el login.
- [ ] **Etapa 28 — Enlace de confirmación de correo:** hoy abre la "Site URL" de Supabase en el navegador (la cuenta sí queda confirmada). Con el deep link de la etapa 27, hacer que abra la app.

## Google OAuth (rama `feat/google-oauth`)

- [ ] **Etapa 29 — Inicio con Google:** sobre el development build de la etapa 11, botón de Google visible, elección de rol en el primer inicio y la función `set_initial_role`.

## Búsqueda con IA (rama `feat/ai-search`)

- [ ] **Etapa 30 — Búsqueda con IA y geocodificación (API).** La API interpreta un texto libre ("cuarto para 2 cerca de la UNA") y lo convierte en filtros de `search_properties`; la geocodificación (Nominatim, gratis y sin clave) convierte lugares en coordenadas y llena la dirección del pin del formulario. Proveedor de IA por elegir.

## Decisiones tomadas

- Registro con confirmación de correo.
- Google queda fuera de Foundation.
- Textos en `es`, con tuteo, y en `en`.
- Los accesos rápidos del inicio son genéricos y reemplazables: los de los mockups son solo una referencia inicial.
- Agenda (inicio del gestor) se descarta; en su lugar va un acceso a Tickets.
- El correo vive solo en `auth.users` y se lee con `get_user_emails`, con la misma visibilidad que el teléfono: el dueño de una propiedad publicada es contactable desde el catálogo.
- El inquilino contacta al dueño por fuera de la app (WhatsApp o correo); el contrato lo crea el dueño buscando al inquilino por correo.
- La API de Express solo hace lo que necesita secretos o servicios externos; lo demás va directo a Supabase con RLS. Usa la misma autenticación de Supabase. Por ahora corre local.
- Mapas con MapLibre y OpenFreeMap en lugar de Google Maps, porque Google exige una cuenta de facturación y no tenemos.
  - El proveedor queda aislado en `components/ui/map/`, para poder cambiar a Google Maps si después hay facturación.
  - MapLibre no funciona en Expo Go, así que se adelanta el development build.
- Google OAuth (etapa 29) no necesita cuenta de facturación: la pantalla de consentimiento y los client IDs de OAuth son gratis.
- La búsqueda con IA y la geocodificación van juntas, en la API, en la etapa 30 (rama `feat/ai-search`). Descubrimiento no usa la API: filtros y mapa van directo a Supabase con `search_properties`.