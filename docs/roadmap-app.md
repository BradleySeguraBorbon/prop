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
  - Próximo pago del inquilino calculado con `payment_day` (no depende de que existan filas en `payments`, que desde la etapa 17 se generan con el contrato).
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
- [x] **Etapa 17 — Seguimiento de pagos** `contracts/[id]/payments` (migración `payment_schedule`).
  - Las cuotas se generan solas: al crear el contrato, al reactivarlo (desde hoy), al editar términos (se recalculan las futuras pendientes) y, sin fecha de fin, manteniendo 12 meses por delante (`ensure_contract_payments`). Al finalizar se borran las futuras pendientes; las anteriores quedan en solo lectura.
  - Dueño y gestor con `pagos`: indicadores, filtros y cuotas con confirmar, rechazar o marcar pagado. Inquilino: tarjeta de próximo pago con su aviso (`report_payment`, que ahora guarda `reported_at`) e historial por año.
  - Solo el inquilino y quien tiene `pagos` ven los pagos: el gestor de mantenimiento queda fuera por RLS y en la app.
  - Conecta "Pagos" del contrato y "Ver pagos" del inicio del inquilino. `TitleHeader` (compartido con la bitácora), `FilterPills` e `InfoIndicator` en `components/ui`.

## Tickets (rama `feat/tickets`)

- [x] **Etapa 18 — Lista de tickets** `contracts/[id]/tickets` (migración `ticket_numbers`), con variantes por rol.
  - Cada ticket tiene un número correlativo dentro de su contrato (#1, #2…), que asigna el trigger `tickets_set_number`.
  - Filtros por variante: el dueño, por los sin responsable; el gestor (también el coadministrador), por los asignados a él; el inquilino, solo por estado. `?filter=mine` abre la lista ya filtrada.
  - Tarjeta del mockup: prioridad con los tokens `priority`, categoría, estado, responsable y, abajo, la fecha comprometida, la de resolución o las fotos del reporte. `IconFlag` en `components/ui`.
  - Conecta "Tickets" del contrato, del detalle de gestión, de los paneles del dueño y del gestor, y del inicio del inquilino.
  - Sin pantalla temporal del gestor: "Tickets asignados" y "Tickets" de su inicio llevan a Propiedades con el filtro "Con tickets", y "Tickets" de cada propiedad abre la lista en "Asignados a mí".
  - El "+" se ve con contrato activo y plan vigente.
  - Ajustes compartidos: `FilterPills` en una sola línea con scroll horizontal; `Avatar` con la letra proporcional al círculo y centrada; `InactivePlanNotice` (aviso de plan inactivo, con un texto para el propietario y otro para los demás) en contrato, pagos, tickets y gestores.
- [x] **Etapa 19 — Detalle de ticket** `contracts/[id]/tickets/[ticketId]` y sus modales (migración `ticket_details`). El estado solo cambia al registrar un avance.
  - Detalle: resumen, responsable y fecha, evidencia (fotos con URL firmada, a pantalla completa al tocarlas) y la línea de tiempo de actualizaciones.
  - "Editar datos" (título, categoría, prioridad, descripción y fotos): quien tiene `tickets`, o el inquilino que lo reportó mientras está abierto, sin la prioridad. Al editar, las fotos solo se agregan: los adjuntos no se borran.
  - "Registrar avance": estado, fecha, mensaje y fotos. Reasignar requiere además `contrato` (dueño y coadministrador); los posibles responsables salen de `ticket_assignees`. El inquilino ve "Responder": mensaje y fotos.
  - Conecta el "+" de la lista (crear, que abre el ticket nuevo) y el toque en cada tarjeta. El ticket nuevo se asigna al gestor predeterminado de la propiedad.
  - Límites: título de 60 caracteres, y descripción y mensajes de 280 (zod y `check` en la base). La tarjeta corta título y descripción a 2 líneas.
  - `lib/photos.ts`: compresión de fotos compartida con propiedades. `ChipSelect` acepta íconos.

## Historial y reseñas (rama `feat/contract-history`)

- [x] **Etapa 20 — Historial de contratos** `contracts/history`, sin migración: RLS ya limita al inquilino a sus contratos y al gestor a las propiedades que tiene asignadas.
  - Solo contratos `finalizado`, el que terminó más recientemente primero (`ended_at`, desde la etapa 21; antes se ordenaba por inicio). El inquilino ve la propiedad y su dueño; dueño y gestor, al inquilino.
  - `?propertyId=` lo limita a una propiedad (desde el enlace del contrato). Sin él, el dueño o gestor ve los de todas sus propiedades y cada tarjeta dice de cuál fue.
  - Tocar una tarjeta abre `contracts/[id]`, la misma pantalla del contrato con el contrato finalizado en solo lectura.
  - Conecta el enlace del contrato y "Historial" de los inicios del propietario, el gestor y el buscador.
  - Contrato finalizado: los tickets quedan en solo lectura también en la base (migración `ticket_writes_require_open_contract`, políticas restrictivas con `is_contract_open` e `is_ticket_open`). Los pagos siguen abiertos para cerrar las cuotas que quedaron al finalizar, con el aviso "Contrato finalizado" en Pagos.
- [x] **Etapa 21 — Reseñas** `contracts/[id]/review` (migración `review_mutual_reveal`), entre el inquilino y el dueño, una sobre el otro.
  - Revelación mutua: la reseña de la otra parte queda oculta hasta que ambas envían la suya o vence el plazo de 14 días desde que terminó el contrato. Después del plazo ya no se reseña.
  - `contracts.ended_at` guarda la fecha real de fin y `review_deadline` el plazo; las fija un trigger, no el cliente.
  - La pantalla avisa si la otra parte ya envió la suya (`has_counterpart_reviewed`), sin mostrarla. Calificación de 1 a 5 obligatoria y comentario opcional de hasta 280 caracteres. Enviada, no se edita.
  - Conecta la casilla "Reseñas" del contrato finalizado (el gestor la ve bloqueada: "Entre inquilino y dueño") y el acceso "Reseñas" de los inicios del inquilino, que lleva al historial. Cada tarjeta del historial muestra "Reseña pendiente" mientras puedas reseñar.
  - `StarRating` en `components/ui`. No queda en la bitácora.

## Cuenta (rama `feat/account`)

- [x] **Etapa 22 — Perfil** `(tabs)/profile` y editar perfil `profile/edit`.
  - Perfil: foto, nombre, rol, "Miembro desde", métricas por rol (propietario: propiedades y contratos activos; gestor: propiedades asignadas y tickets abiertos a su cargo; inquilino: contrato activo y anteriores), contacto y menú con "Cerrar sesión".
  - Editar: foto cuadrada (512 px) en `profile-photos/{user_id}/`, borrando la anterior; nombre, apellido y teléfono. El correo y el rol se ven pero no se cambian.
  - Compartido: `Header` con `right` y `showBack`, `Avatar` con `photoUrl`, `lib/phone.ts` (también lo usa el registro) y `refreshProfile()` en `AuthProvider`.
- [x] **Etapa 23 — Ajustes** `settings`: editar perfil, "Mi plan" (propietario; navega en la etapa 25), idioma y cerrar sesión.
  - Idioma: del teléfono, español o inglés, guardado en el dispositivo (`lib/i18n/language.ts`). Se aplica antes de ocultar el splash.
  - Sin cambiar contraseña, eliminar cuenta, ayuda ni moneda por ahora.
- [x] **Etapa 24 — Notificaciones** `(tabs)/notifications` (migración `notification_codes`).
  - Las crean triggers con `code` + `data` (tickets, pagos, contrato, solicitudes, gestores y reseñas); la app las traduce. Quien hace la acción no se notifica.
  - Duran 7 días: la política de lectura oculta las vencidas y `pg_cron` las borra a diario. El historial es la bitácora.
  - Agrupadas en hoy y esta semana. Tocar una la marca como leída y abre su pantalla; las invitaciones a gestionar se aceptan o rechazan ahí mismo.
  - Contador de no leídas (`UnreadNotificationsProvider`) en la pestaña, los inicios y la campana del panel. Se actualiza al cambiar de pestaña y al volver a la app; sin tiempo real por ahora (se puede sumar en el provider).

## Planes (rama `feat/plans`)

- [x] **Etapa 25 — Planes y selección de propiedades.**
  - `plans` (mockup `prop_planes_propietario` adaptado): Básico, Pro y Max con selector mensual/anual, el ahorro del plan anual, la suscripción vigente (o en gracia) y el acceso a la selección. Todos los planes incluyen lo mismo; solo cambia cuántas propiedades cubren.
  - `plans/properties` (sin mockup): marca y desmarca `is_managed` con el contador del plan; sin plan o con el cupo lleno solo se puede desmarcar. La base valida el límite (`PLAN_UNIT_LIMIT`, `PLAN_REQUIRED`).
  - Conecta "Planes" del inicio del propietario, "Mi plan" de Ajustes y el aviso `InactivePlanNotice` (solo para el propietario).
- [x] **Etapa 26 — Checkout** `checkout` (mockup `prop_checkout`): completo con la pasarela demo (etapa 32); la pasarela real queda como trabajo futuro.
  - [x] Pantalla: plan y período, propiedades adicionales (Stepper, solo Max), método (tarjeta o SINPE Móvil) y total. Sin campos de tarjeta: los captura la pasarela.
  - [x] Migración `plan_checkout`: `create_checkout` (calcula el monto y registra la transacción pendiente) y `complete_checkout` (solo `service_role`; crea o renueva la suscripción, idempotente).
  - [x] API: `POST /checkout`, `POST /webhooks/payments` (secreto compartido, provisional) y la interfaz `PaymentGateway`. Hoy responde `PAYMENT_GATEWAY_UNAVAILABLE`.
  - [ ] Trabajo futuro — elegir la pasarela real: implementar `PaymentGateway`, verificar su firma en el webhook, definir el regreso a la app tras pagar y probar el flujo completo. Pendiente de decidir: prorrateo al cambiar de plan y renovación automática.

## Recuperar contraseña y deep links (rama `feat/password-recovery`)

- [x] **Etapa 27 — Recuperar contraseña** (sin mockup).
  - "¿Olvidaste tu contraseña?" en el login lleva a `(auth)/forgot-password`: pide el correo y muestra "Revisa tu correo" exista o no la cuenta.
  - El enlace abre `prop://reset-password?code=…` (`reset-password`, ruta fuera de los guards de sesión, porque canjear el código crea una sesión). Se canjea con PKCE (`flowType: pkce` en el cliente de Supabase), se guarda la contraseña y la sesión queda iniciada. "Cancelar" cierra la sesión de recuperación. Un enlace vencido o usado muestra "Enlace no válido" y permite pedir otro.
  - **Configuración manual:** agregar `prop://reset-password` a los Redirect URLs de Supabase (Authentication > URL Configuration).
- [x] **Etapa 28 — Enlace de confirmación de correo** (sin mockup).
  - El registro envía `emailRedirectTo` y el enlace abre `prop://confirm-email?code=…` (`confirm-email`, ruta fuera de los guards de sesión). El código se canjea con PKCE, que reutiliza `exchangeOnce` de la etapa 27: muestra "Cuenta confirmada" y entra a la app.
  - Si el canje falla (enlace abierto en otro dispositivo, vencido o usado), la cuenta igual quedó confirmada: muestra "Cuenta confirmada" y lleva al login.
  - **Configuración manual:** agregar `prop://confirm-email` a los Redirect URLs de Supabase (Authentication > URL Configuration), o `prop://**` para cubrir ambos enlaces.

## Google OAuth (rama `feat/google-oauth`)

- [x] **Etapa 29 — Inicio con Google** (migración `google_initial_role`).
  - Selector de cuentas nativo con `@react-native-google-signin/google-signin`; el `idToken` se canjea con `signInWithIdToken`. Requiere recompilar el development build. Cerrar sesión también olvida la cuenta de Google.
  - Botón y divisor en login y registro (`GoogleButton`). Una cuenta nueva de Google queda con `users.role_selected = false` y los guards la llevan a `complete-profile`: rol, nombre, apellido (precargados de Google) y teléfono, guardados una sola vez con `set_initial_role` (`ROLE_ALREADY_SET` si ya estaba completo). Comparte `ProfileFields` y `profileSchema` con el registro.
  - **Configuración manual** (sin facturación):
    - Google Cloud: pantalla de consentimiento "External" (en Testing, con usuarios de prueba), cliente OAuth **Web** y cliente **Android** con `com.prop.app` y el SHA-1 del keystore (`cd android && ./gradlew signingReport`; el de release necesitará el suyo).
    - Supabase > Authentication > Providers > Google: client ID y secreto del cliente Web, con "Skip nonce check" activado.
    - `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` en `app/.env`.

## Búsqueda con IA (rama `feat/ai-search`)

- [x] **Etapa 30 — Búsqueda con IA y geocodificación (API)** (sin mockup).
  - `search`: un botón con destellos junto a los chips despliega una barra de texto. La API (`POST /search/ai`) interpreta el texto ("cuarto para 2 cerca de la UNA, máximo 150 mil") y los filtros resultantes **reemplazan** a los actuales; la consulta sigue yendo directo a Supabase.
  - Un lugar que es provincia, cantón o distrito llena el chip de zona. Cualquier otro sitio se geocodifica y filtra por 2 km a su alrededor: aparece el chip removible "Cerca de …" y el mapa se centra ahí. Si el lugar no se encuentra, un aviso y se busca sin él. El filtro de tipo admite uno solo: si el texto pide varios, no se filtra por tipo.
  - Proveedor: **Gemini** (Google AI Studio, plan gratuito) detrás de la interfaz `AiProvider`. Reintenta si responde 503 y usa un modelo de respaldo. Variables y notas en `api/.env.example` y `api/README.md`.
  - `properties/new` y editar: "Seleccionar ubicación en mapa" va **primero** en la sección Ubicación (el mockup lo tenía al final, cuando la dirección ya suele estar escrita). Al confirmar el pin, si la dirección está vacía se sugiere la del punto (`GET /geocode/reverse`, Nominatim); nunca pisa lo escrito y provincia, cantón y distrito se eligen a mano.
  - Requiere sesión: la búsqueda solo se abre desde los inicios del inquilino, ya con sesión, así que no aplica el caso sin ella.
  - Después, en el QA de la v1 (QA-18), la barra de texto quedó siempre visible sobre los filtros, sin el botón que la abría.

## Versión 1.0 (rama `feat/release-1.0`)

Entrega final: 13/11/2026. Las etapas van en orden. **(Claude)** es código o documentación; **(Manual)** se hace en dashboards, cuentas o la terminal.

- [x] **Etapa 31 — Identidad visual (Claude).** Logo reemplazable: una sola fuente y todo lo demás se genera de ella.
  - **Nombre:** "Prop" es el nombre en clave del proyecto (repo, código, servicios como Render y Supabase, `slug`, esquema `prop://`). El nombre comercial se decide junto con el logo y solo cambia lo que ve el usuario: `name` en `app.json` y una clave `appName` de i18n que interpolan los textos que hoy dicen "Prop". El paquete solo se cambia antes de publicar en Google Play (después ya no se puede).
  - Fuente única en `app/assets/brand/`: `logo.svg` (a color) y `logo-mono.svg` (silueta de un color, para el ícono monocromo de Android y el splash).
  - `npm run icons` (script `app/scripts/generate-icons.mjs`, con `sharp` como dependencia de desarrollo) genera desde esos SVG `icon`, el ícono adaptable de Android (fondo, frente y monocromo), el splash y el favicon en `assets/images/`. Los colores de fondo salen de la marca del tema.
  - Componente `Logo` en `components/ui` (con `react-native-svg`), que usa la bienvenida en lugar de `IconHome`.
  - El ícono de iOS pasa a `icon.png` (se borra `assets/expo.icon`, que es de Expo).
  - **Cambiar el logo después:** reemplazar los dos SVG, `npm run icons` y recompilar (los íconos y el splash son nativos).
  - [x] (Manual) Elegir el logo: dos techos con chimenea, en `app/assets/brand/`. Nombre comercial: **Propik**, con paquete `com.propik.app` (Android e iOS; antes `com.prop.app`).
- [x] **Etapa 32 — Pasarela demo.**
  - [x] (Claude) `demoGateway` en `api/src/lib/payments/demo.ts`, activa con `PAYMENT_GATEWAY=demo`: aprueba el pago con `complete_checkout` (secret key) y devuelve `prop://plans`. La app, al recibir un enlace propio, vuelve a Planes con `router.dismissTo` en lugar de abrir un navegador. Cierra la etapa 26; la pasarela real queda como trabajo futuro (otra implementación de `PaymentGateway`).
  - [x] (Manual) Probar en local: agregar a `api/.env` `SUPABASE_SECRET_KEY` (Supabase > Project Settings > API Keys > Secret key) y `PAYMENT_GATEWAY=demo`, correr `npm run dev` y comprar un plan desde Checkout con `propietario@prop.test`. Debe volver a Planes con el plan activo.
- [x] **Etapa 33 — Despliegue.**
  - [x] **API en Render.**
    - [x] (Claude) `npm start` funciona sin `.env` (`--env-file-if-exists`).
    - [x] (Manual) En [render.com](https://render.com): New > Web Service > conectar el repo de GitHub.
      - Root Directory `api`, Runtime Node, Build `npm ci && npm run build`, Start `npm start`, Instance Free, Health Check Path `/health`. Si el repo no aparece: GitHub > Settings > Applications > Render > Configure y darle acceso a `prop`.
      - Variables: las de `api/.env.example` (`SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY`, `AI_API_KEY`, `AI_MODEL`, `AI_FALLBACK_MODEL`, `AI_THINKING_LEVEL`), más `PAYMENT_GATEWAY=demo` y `NODE_VERSION=24`. `PORT` lo pone Render.
      - Rama: `feat/release-1.0` mientras se prueba; `main` al final.
      - Probar `https://<servicio>.onrender.com/health`. En el plan gratuito se duerme tras 15 min sin uso: el primer request tarda cerca de un minuto.
  - [x] **App con EAS.**
    - [x] (Claude) `app/eas.json` con los perfiles `development`, `preview` (APK) y `production` (AAB), y las `EXPO_PUBLIC_*`. `EXPO_PUBLIC_API_URL` apunta a `https://prop-api-mmu3.onrender.com`.
    - [x] (Manual) Dentro de `app/`: `npx eas-cli@latest login` (cuenta de Expo) y `npx eas-cli build:configure` (plataforma Android). Crea el proyecto en Expo y agrega a `app.json` `extra.eas.projectId` y `owner`; ese cambio se sube al repo.
    - [x] (Manual) `npx eas-cli build -p android --profile preview`. La primera vez pregunta si genera un keystore: aceptar. El APK se descarga del enlace o el QR que da al terminar.
    - [x] (Manual) Google Sign-In con el paquete nuevo `com.propik.app`. En Google Cloud > APIs & Services > Credentials (mismo proyecto del cliente Web), crear dos clientes OAuth **Android** con `com.propik.app`:
      - **EAS (APK):** SHA-1 de `npx eas-cli credentials -p android` > perfil `preview` > Keystore.
      - **Desarrollo local** (al volver a compilar en local): `npx expo prebuild --clean` (regenera `android/` con el paquete, el nombre y los íconos nuevos), luego `cd android && ./gradlew signingReport` y usar el SHA-1 de `debug`. Recompilar con `npx expo run:android`; la app vieja `com.prop.app` queda instalada aparte y se puede desinstalar.
      - El cliente Web y `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` no cambian. Los clientes de `com.prop.app` se pueden borrar. Los cambios en Google tardan unos minutos.
- [x] **Etapa 34 — Pruebas y documentación.**
  - [x] (Manual; Claude corrige lo que falle) Prueba en el APK y en el development build, por rol, siguiendo el flujo de la defensa. Los reportes y su corrección están en [qa/qa-v1.md](qa/qa-v1.md) (QA-01 a QA-38), junto con la revisión de seguridad (QA-17).
  - [x] (Claude) README raíz, de la app y de la API, y este roadmap, al estado de la v1.0.
- [ ] **Etapa 35 — Entrega final (Manual).**
  - [x] **Modelo de datos:** el Draw.io del segundo avance se hizo con 38 migraciones; hoy son 43. Cambios de las migraciones 39 a 43 (`tickets.number` ya estaba en el diagrama):
    - `users`: + `role_selected` (boolean, por defecto true).
    - `contracts`: + `ended_at` (timestamptz) y + `review_deadline` (timestamptz).
    - `notifications`: + `code` (text) y + `data` (jsonb); `title` pasa a opcional.
    - `transactions`: + `plan_id` (uuid, FK a `plans.id`: agregar la relación), + `extra_units` (integer) y + `payment_method` (enum `tarjeta` | `sinpe_movil`).
    - Exportar la imagen nueva para el documento. La fuente de verdad es `supabase/migrations/` (o `app/src/types/database.ts`).
  - [x] **Documento del proyecto:** partir del segundo avance, que ya tiene la estructura, y pasarlo a entrega final. La consigna pide propuesta desarrollada, modelo de datos y cualquier aspecto importante.
    - Portada: "Entrega final".
    - 2.1 Herramientas: el LLM es **Gemini** (con modelo de respaldo); la geocodificación, **Nominatim**; el despliegue, **Render** (API) y **EAS** (APK); Google ya está implementado.
    - 2.2 Base de datos: la imagen nueva del Draw.io y "43 migraciones".
    - 2.3 Infraestructura: en el diagrama, LLM → Gemini y Pasarela → "demo (la real, trabajo futuro)". El texto de la pasarela pasa a la demo, que activa el plan al instante.
    - 3.1 Pantallas: Notificaciones, Perfil y Ajustes también son del gestor. Agregar las que no tenían mockup: recuperar contraseña, completar perfil (Google), detalle de solicitud de contrato, reactivar contrato y selección de propiedades del plan. Mencionar el nombre y logo **Propik**.
    - 4 Distribución: la v1 se entrega como APK de EAS; Google Play (prueba cerrada) sigue como siguiente paso.
    - 6 Situaciones (agregar a la de mapas): IA (modelos de Gemini que se retiran o se saturan → modelo de respaldo); pasarela sin proveedor → pasarela demo detrás de una interfaz; teclado en Android de borde a borde (el alto del teclado no incluía la barra de navegación, QA-04); Google Sign-In (SHA-1 por keystore y cambio de paquete a `com.propik.app`); Render gratuito, que se duerme; límite de correos de Supabase → SMTP.
    - 7 Avance → "Resultado final": las 35 etapas completas, la ronda de QA (38 reportes, ver `docs/qa/qa-v1.md`) y la revisión de seguridad. Lo que queda fuera: push, iOS, Play, pasarela real.
  - [x] **Manual técnico:** a partir de los README (arquitectura, RLS, instalación, despliegue). En [Manual Técnico - Propik.pdf](Manual%20Técnico%20-%20Propik.pdf); el de usuario, en [Manual de Usuario - Propik.pdf](Manual%20de%20Usuario%20-%20Propik.pdf).
  - [x] **Manual de usuario:** por rol (propietario, gestor, inquilino), con capturas del APK. Hecho por el equipo, junto con la prueba del flujo de la defensa.
  - [ ] **Defensa:** guion de unos 8 minutos, preparación y restauración de la demo en [defense-plan.md](defense-plan.md) (`supabase/scripts/reset_defense_demo.sql` después de cada ensayo). Se marca al presentarla.

## Pendientes antes de producción

- **SMTP propio en Supabase.** El correo integrado permite muy pocos envíos por hora para todo el proyecto (confirmación de registro y recuperar contraseña comparten el cupo), y al pasarlo la app muestra "pediste demasiados enlaces". Ya hay un SMTP configurado (Authentication > Emails > SMTP Settings) con una cuenta personal/académica, solo para desarrollo y pruebas. Antes de producción, cambiarlo por una cuenta que no sea de uso personal ni académico (por ejemplo un dominio propio del proyecto) y revisar Authentication > Rate Limits.
- **Teclado y safe area en iOS.** En Android quedó revisado en el QA de la v1: `useKeyboardHeight` suma la barra de navegación del sistema, que React Native deja fuera del alto del teclado (QA-04), y lo usan todas las hojas y pantallas con campos. Falta probarlo en iOS, que no se compiló para la v1.
- **Pasarela de pago real.** La v1 usa la pasarela demo, que activa planes sin cobrar: en producción, `PAYMENT_GATEWAY` va vacío hasta integrar la real (etapa 26, trabajo futuro).
- **Límite de uso compartido.** El límite de la IA y la geocodificación vive en memoria; con más de una instancia de la API, pasarlo a un almacén compartido.

## Decisiones tomadas

- Registro con confirmación de correo.
- Google queda fuera de Foundation.
- Google usa el selector de cuentas nativo (no el navegador): mejor experiencia en móvil, a cambio de recompilar y registrar el SHA-1.
- Textos en `es`, con tuteo, y en `en`.
- Los accesos rápidos del inicio son genéricos y reemplazables: los de los mockups son solo una referencia inicial.
- Agenda (inicio del gestor) se descarta; en su lugar va un acceso a Tickets.
- Los tickets del gestor no tienen pantalla propia entre propiedades: sus accesos del inicio llevan a Propiedades con el filtro "Con tickets", y de ahí a la lista de cada contrato en "Asignados a mí".
- Los tickets se numeran por contrato, no de forma global: el número es corto y no revela el volumen de la plataforma.
- El correo vive solo en `auth.users` y se lee con `get_user_emails`, con la misma visibilidad que el teléfono: el dueño de una propiedad publicada es contactable desde el catálogo.
- El inquilino contacta al dueño por fuera de la app (WhatsApp o correo); el contrato lo crea el dueño buscando al inquilino por correo.
- La API de Express solo hace lo que necesita secretos o servicios externos; lo demás va directo a Supabase con RLS. Usa la misma autenticación de Supabase. Por ahora corre local.
- Mapas con MapLibre y OpenFreeMap en lugar de Google Maps, porque Google exige una cuenta de facturación y no tenemos.
  - El proveedor queda aislado en `components/ui/map/`, para poder cambiar a Google Maps si después hay facturación.
  - MapLibre no funciona en Expo Go, así que se adelanta el development build.
- Google OAuth (etapa 29) no necesita cuenta de facturación: la pantalla de consentimiento y los client IDs de OAuth son gratis.
- La búsqueda con IA y la geocodificación van juntas, en la API, en la etapa 30 (rama `feat/ai-search`). Descubrimiento no usa la API: filtros y mapa van directo a Supabase con `search_properties`; la API solo interpreta el texto.
- La IA es Gemini en su plan gratuito, porque es gratis, entiende bien el español y devuelve JSON con esquema. En el plan gratuito Google puede usar los prompts para mejorar sus productos: aquí son búsquedas de alquiler sin datos personales. Los límites y los modelos cambian seguido, por eso el proveedor va detrás de `AiProvider` y el modelo, el respaldo y el razonamiento son variables de entorno.
- "Cerca de un lugar" usa un radio fijo de 2 km. La dirección del pin es solo una sugerencia editable, por eso el mapa va primero y rellena solo un campo vacío: Nominatim devuelve el objeto más cercano, que no siempre es la calle exacta, y sus nombres no coinciden de forma fiable con el catálogo `admin_divisions`.