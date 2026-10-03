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
  - Próximo pago del inquilino calculado con `payment_day` (no depende de que existan filas en `payments`; quién las crea se decide en la etapa 17).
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
  - [x] **Parte 1 — Solicitud de contrato** (migración `contract_requests`).
    - El dueño (o un gestor con `contrato`) busca al inquilino por correo en `properties/[id]/contract-new` y le envía una solicitud con los términos.
    - El contrato se crea solo cuando el inquilino acepta en `contracts/requests/[id]`. Quien la envió puede cancelarla mientras está pendiente.
    - El detalle de gestión muestra la solicitud pendiente; el inicio del buscador, la más reciente y un enlace a las demás (Notificaciones, etapa 24).
    - La propiedad pasa a `ocupada` al crearse el contrato y a `pausada` al terminar; el dueño la vuelve a publicar a mano.
  - [x] **Parte 2 — Gestión del contrato** (migración `contract_management`).
    - `contracts/[id]` (dueño y gestores) y la pestaña Contrato del inquilino comparten la vista del mockup: banda con la contraparte y métricas, que se compacta al hacer scroll.
    - Editar detalles y agregar evento con fecha (`occurred_on`); el inquilino ve todo en solo lectura.
    - Eventos en vista de calendario o de próximos (pagos, tickets y eventos), con la lista completa en una hoja.
    - Menú ⋮: finalizar el contrato o reactivarlo con una solicitud que el inquilino acepta. Aviso breve de que la app no sustituye un contrato legal.
    - Pagos, tickets, bitácora, reseñas e historial se ven pero navegan en sus etapas.
- [x] **Etapa 16 — Bitácora** `contracts/[id]/logbook`, reutilizando las traducciones por `event_code` del namespace `contracts`.
  - Acceso "Bitácora" conectado desde la cuadrícula Gestión en `ContractOverview`, `ManagementDetail` y el quick action del inquilino en `TenantHome`.
  - Textos de eventos con `useEventText`; nodo de la línea de tiempo con el token `timelineNode`.
  - Orden: `occurred_on` y `created_at` como desempate dentro del mismo día.
- [ ] **Etapa 17 — Seguimiento de pagos** `contracts/[id]/payments`: registrar, confirmar o rechazar con `pagos`; el inquilino solo avisa un pago (`report_payment`). Conecta "Ver pagos".
  - Conectar el acceso "Pagos" de `ContractOverview` y "Ver pagos" del inicio del inquilino. Reutilizar `contracts/payments.ts` (`isOverdue`, `nextPaymentDate`).
  - **Decisión pendiente, antes de empezar:** quién crea las filas mensuales de `payments`. Hoy nadie las crea: el calendario y el próximo pago se calculan con `payment_day`, y solo los datos de prueba tienen filas. Registrar, confirmar y `report_payment` trabajan sobre filas existentes. Opciones:
    - Trigger al crear o reactivar el contrato, con todas las cuotas hasta `end_date` (no cubre contratos sin fin).
    - Tarea programada en la API, que crea la cuota de cada mes (requiere la API desplegada).
    - Crear la fila del mes al registrar o avisar el pago, y seguir calculando lo pendiente (sin infraestructura nueva).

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