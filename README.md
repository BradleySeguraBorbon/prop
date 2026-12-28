# Prop

Aplicación móvil de búsqueda y gestión de alquileres residenciales de largo plazo, enfocada en zonas fuera del GAM (Pérez Zeledón / Zona Sur).

El nombre comercial es **Propik**. "Prop" es el nombre en clave del proyecto (repo, código, servicios y esquema `prop://`); ver [app/README.md](app/README.md).

## Estructura

```
prop/
  app/        Cliente móvil (React Native + Expo)
  api/        API para lo que necesita secretos o servicios externos (Express)
  supabase/   Migraciones del esquema, datos de prueba y test de RLS
  docs/       Roadmap, registro de QA, mockups y propuestas de marca
```

## Stack

- **Cliente:** React Native + Expo SDK 57 (Expo Router, development build), compilado con EAS
- **Base de datos, Auth y Storage:** Supabase (PostgreSQL con RLS)
- **API:** Express 5 + TypeScript, desplegada en Render
- **Mapas:** MapLibre con teselas de OpenFreeMap; geocodificación con Nominatim (OpenStreetMap)
- **IA:** Gemini, para convertir la búsqueda en texto libre en filtros
- **Inicio de sesión:** correo y contraseña, o Google

## Requisitos previos

- Node.js y npm
- Cuenta de Supabase con acceso al proyecto (solicitar invitación)
- Acceso al repositorio

## Instalación

```bash
git clone <url-del-repo>
cd prop
npm install
npx supabase login
npx supabase link --project-ref <project-ref>
```

El `project-ref` es el identificador del proyecto en Supabase, visible en el Project URL (`https://<project-ref>.supabase.co`) o en Project Settings > General como "Reference ID".

El comando `link` solicita la contraseña de la base de datos. Pedirla por un canal seguro.

No es necesario ejecutar `db push` tras el clon: la base ya tiene todas las migraciones aplicadas.

## Modelo de acceso

Cada cuenta elige **un solo rol** al registrarse (`users.role`): `propietario`, `inquilino` o `gestor`. No se puede cambiar después; para operar con otro rol se usa otra cuenta.

El gestor es quien atiende propiedades ajenas (encargado de mantenimiento, coadministrador de condominio). Su acceso no viene del rol, sino de una asignación **por propiedad**:

- `property_manager_roles` es el catálogo de subroles, con un arreglo `permissions`. Hoy existen `mantenimiento` (`{tickets}`) y `coadministrador` (`{tickets,contrato,pagos}`).
- `property_managers` asigna a un gestor a una propiedad con un subrol, un `status` (`pendiente`, `activo`, `rechazado`, `revocado`) y un `is_default` que indica quién recibe los tickets nuevos de esa propiedad.
- `has_property_permission(property_id, permiso)` resuelve todo el control de acceso: devuelve true si el usuario es el dueño o un gestor activo cuyo subrol incluye ese permiso.

**Agregar un nivel de acceso nuevo es insertar una fila en el catálogo, no modificar el esquema ni las políticas.** Por eso ninguna política debe comparar contra `owner_id` directamente cuando lo que evalúa es un permiso; debe llamar a la función.

## Base de datos

Se trabaja sobre un único proyecto de Supabase compartido. El esquema se versiona con archivos de migración en `supabase/migrations/`, nunca editando la base directamente desde el dashboard.

### Crear un cambio de esquema

```bash
npx supabase migration new <nombre_descriptivo>
```

Genera un archivo SQL vacío con timestamp. Escribir el SQL ahí, commitearlo y abrir un pull request. **Primero se fusiona y después se aplica:** con el PR ya en `develop`, una sola persona a la vez actualiza su rama `develop` y ejecuta:

```bash
npx supabase db push
```

El otro colaborador solo necesita `git pull`, ya que la base compartida ya tiene el cambio.

`db push` lleva registro de las migraciones aplicadas, por lo que ejecutarlo dos veces no duplica nada.

### Consideraciones

- **RLS está habilitada en todas las tablas.** Una tabla sin políticas está completamente cerrada y no devuelve datos desde el cliente. Toda tabla nueva debe incluir `alter table ... enable row level security` en su migración.
- **Los enums se amplían, no se editan.** Agregar un valor es `alter type ... add value 'nuevo'`. Si en la misma migración se inserta un registro que usa ese valor nuevo, hay que separarlo en dos archivos: PostgreSQL no permite usar un valor de enum en la misma transacción donde se creó.
- **Al agregar un valor a un enum, revisar los triggers que lo usan en un `case`.** Varias funciones arman el título del evento de bitácora a partir del estado; una rama faltante devuelve null y rompe el `insert` por el `not null` de `contract_events.title`.
- **Los campos de estado usan enums, no `text`.** Mantener esa convención en tablas nuevas.

## Bitácora

`contract_events` es la línea de tiempo del contrato y es **inmutable**: no se actualiza ni se borra.

- Los eventos derivados (contratos, tickets, pagos) los escriben triggers `security definer`, que registran el `actor_id` desde `auth.uid()`. Cuando es nulo, se muestra como "Sistema".
- Los eventos manuales son los que inserta el propietario desde "Agregar evento", y son los únicos que entran con `event_type = 'evento'`. Su `occurred_on` es el día en que ocurrió u ocurrirá (puede ser futuro) y lo ubica en el calendario del contrato; `created_at` es cuándo se registró.
- **Toda acción nueva que deba quedar registrada se implementa como trigger, no escribiendo desde el cliente.**

## Notificaciones

Avisos dentro de la app (sin push por ahora). Como la bitácora, guardan `code` + `data` y la app arma el texto; `title` y `body` solo quedan para filas anteriores.

- **Las crean triggers `security definer`**, nunca el cliente, mediante `notify()`, que descarta al autor de la acción (`auth.uid()`). `contract_property_members(contrato, permiso)` da el dueño y los gestores activos con ese permiso.
- **Qué avisa a quién:**
  - desde la bitácora: ticket creado (dueño, gestores con `tickets` e inquilino), asignado (responsable), avance o respuesta (quien lo reportó, responsable y dueño); aviso de pago (quien tiene `pagos`), pago registrado, devuelto a pendiente o atrasado (inquilino); contrato finalizado o cancelado (ambas partes) y editado (inquilino);
  - solicitudes de contrato: recibida y cancelada (inquilino), aceptada o rechazada (quien la envió);
  - gestores: invitación (gestor) y su respuesta (dueño);
  - reseñas: recibida (destinatario), sin su contenido.
- **Duran 7 días.** La política de lectura oculta las vencidas y el trabajo `purge-old-notifications` de `pg_cron` las borra a diario (3:00 de Costa Rica). El historial permanente es la bitácora.
- Un código nuevo necesita su traducción en la app (`features/notifications`).

## Tickets

- El estado de un ticket no se cambia con un `update` directo: se inserta una fila en `ticket_updates` con `new_status`, y un trigger actualiza el ticket y registra el evento en la bitácora. Un `update` directo dejaría el cambio sin autor ni rastro.
- `ticket_attachments` guarda las imágenes del reporte y de las respuestas, con la ruta del bucket en `storage_path`, no una URL pública.
- Un ticket nuevo se asigna automáticamente al gestor marcado como `is_default` en su propiedad; si no hay ninguno, queda sin responsable.
- Cada ticket tiene un `number` correlativo dentro de su contrato (#1, #2…), que asigna el trigger `tickets_set_number`. El cliente no lo fija ni lo cambia: los grants por columna no lo incluyen.
- Reasignar un ticket requiere `contrato` además de `tickets` en la app (dueño y coadministrador). Los posibles responsables salen de `ticket_assignees(contrato)`, porque RLS no deja que un gestor vea las asignaciones de los demás.
- Largo máximo: título de 60 caracteres, y descripción y mensajes de 280 (`check` en la base).

## Políticas RLS

Las políticas aplican igual desde la app y desde la API, porque ambas usan el JWT del usuario. `service_role` solo se usa donde no hay usuario, como el webhook de la pasarela de pago.

- **Funciones auxiliares.** La lógica que cruza tablas vive en funciones `security definer`, que no pasan por RLS y evitan la recursión entre políticas:
  - `is_property_member`, `can_view_property` y `can_view_user`;
  - `has_contract_permission`, `has_contract_property_permission` y `can_view_contract`;
  - `can_view_ticket`, `has_ticket_permission` y `user_role_of`;
  - `contract_review_counterpart`, `are_reviews_revealed` y `has_counterpart_reviewed`.

  Todas se apoyan en `has_property_permission`.
- **Grants por columna.** RLS limita filas, no columnas. Donde un usuario puede editar su fila pero no todos sus campos, se retira el `update` general y se otorga solo sobre las columnas permitidas:

  | Tabla | Qué protege |
  |---|---|
  | `users` | el `role` no se cambia |
  | `properties` | ni `owner_id` ni el destacado |
  | `tickets` | ni estado ni fechas |
  | `notifications` | solo se edita `is_read` |

  Al agregar una columna editable a estas tablas, hay que otorgarla explícitamente.
- **Triggers de guardia.** Cubren lo que ni la política ni el grant distinguen:
  - el gestor que responde su invitación solo cambia el `status`;
  - el inquilino no cambia la prioridad ni el responsable de su ticket.
- **Funciones para acciones parciales.** El aviso de pago del inquilino entra por `report_payment` y no por un `update`.
- **Búsqueda de cuentas.** Para invitar a un gestor o crear un contrato se usa `find_user_by_email(correo, rol)`, que solo devuelve datos básicos de coincidencias exactas.
- **Correo.** Vive solo en `auth.users`, sin copia en `public.users`. `get_user_emails(ids)` lo devuelve para los usuarios que `can_view_user` permite ver (la misma visibilidad que el teléfono) y omite los demás.
- **Catálogo público.** Sin sesión (`anon`) se ven las propiedades publicadas, sus fotos, su ubicación y el perfil del dueño.
- **Búsqueda.** `search_properties` filtra el catálogo por división (provincia, cantón o distrito, con sus hijas), precio, tipo, capacidad y bordes del mapa. Es `security invoker` (aplica RLS) y además exige `status = 'publicada'`, para que el dueño no vea ahí sus propiedades sin publicar. Devuelve el total de coincidencias en `total_count`.
- **Guardados.** `user_saved_properties` solo se ve y se modifica por su dueño; una propiedad guardada que deja de estar publicada desaparece de la lista por RLS, aunque su fila siga.
- **Invitaciones.** El gestor con una invitación pendiente ve la propiedad que lo invita y a su dueño (`can_view_property` y `can_view_user`), para decidir si acepta. Sus permisos siguen exigiendo la asignación activa.
- **Solicitudes de contrato.** El contrato no se crea directo: quien tiene `contrato` inserta una fila en `contract_requests` con los términos, y el inquilino la acepta o rechaza con `respond_contract_request`.
  - Al aceptar, la función crea el contrato y cancela las demás solicitudes pendientes del inquilino.
  - Quien la envió puede retirarla con `cancel_contract_request`.
  - La tabla no admite `update` ni `delete` desde el cliente.
  - Un trigger exige que la cuenta sea de inquilino y que ni la propiedad ni el inquilino tengan un contrato activo. Además, hay una sola solicitud pendiente por propiedad.
  - Crear y aceptar exigen plan vigente; cancelar no.
  - Mientras está pendiente, el inquilino ve la propiedad (aunque no esté publicada), a su dueño y a quien la envió; quien tiene `contrato` ve al inquilino.
- **Reactivación.** Un contrato terminado solo vuelve a `activo` con una solicitud aceptada: una fila de `contract_requests` con `contract_id`. Un trigger de guardia rechaza el `update` directo (`CONTRACT_REACTIVATION_REQUIRES_REQUEST`).
- **No es un contrato legal.** La app apoya el proceso, pero no sustituye al contrato. Por eso editar los términos no pide la aceptación del inquilino (queda en la bitácora); crear y reactivar sí.
- **Cuotas de pago.** Las filas de `payments` las genera la base, una por mes: al crear el contrato, al reactivarlo (desde hoy) y al editar sus términos (se recalculan las futuras pendientes). Sin fecha de fin se mantienen 12 meses por delante con `ensure_contract_payments`, que la app llama al abrir el contrato o sus pagos. Al finalizar se borran las futuras pendientes.
- **Lectura de pagos.** Solo el inquilino y quien tiene `pagos` (`has_contract_permission`); el gestor de mantenimiento ve el contrato, pero no sus pagos.
- **Fin del contrato.** `contracts.ended_at` es cuándo terminó de verdad (`end_date` es la fecha prevista) y `review_deadline` el plazo para reseñar, 14 días después. Las fija el trigger `contracts_set_ended_at` al finalizar o cancelar y las borra al reactivar; pisa lo que mande el cliente.
- **Reseñas.** El inquilino y el dueño de un contrato `finalizado` se reseñan una vez, uno al otro; los gestores no reseñan ni las ven. No admiten `update` ni `delete`.
  - **Revelación mutua.** El autor ve la suya siempre. La del otro (y la lectura por rol) se ve solo cuando ambas partes enviaron la suya o venció el plazo (`are_reviews_revealed`).
  - `has_counterpart_reviewed` le dice a una parte si la otra ya envió la suya, sin revelar nada.
  - El trigger `check_review` exige contrato finalizado (`CONTRACT_NOT_ENDED`) y plazo abierto (`REVIEW_WINDOW_CLOSED`). La política exige que el destinatario sea la otra parte (`contract_review_counterpart`, que compara con `owner_id` a propósito: es la persona, no un permiso).
  - Comentario opcional de hasta 280 caracteres.
- **Estado de la propiedad.** Un trigger en `contracts` la pasa a `ocupada` al crearse o reactivarse un contrato y a `pausada` cuando termina o se cancela. El dueño la vuelve a publicar a mano, porque tras un desalojo suele hacer falta mantenimiento.

## Estado actual

Versión 1.0, la de la entrega final del curso. El plan de trabajo está en [docs/roadmap-app.md](docs/roadmap-app.md) y las pruebas finales, en [docs/qa/qa-v1.md](docs/qa/qa-v1.md).

- **Base de datos:** esquema completo con RLS, gestores por propiedad, bitácora, notificaciones, pagos, tickets, reseñas, planes y catálogos semilla.
- **App (Android):** los tres roles completos, con búsqueda (lista, mapa y texto con IA), publicación, contratos, pagos, tickets, bitácora, reseñas, planes y notificaciones, en español e inglés. Se instala como APK de EAS.
- **API:** en Render, con la búsqueda con IA, la geocodificación y el checkout.
- **Pagos:** la API usa una pasarela **demo**, que aprueba el pago al instante sin cobrar. Integrar una pasarela real queda como trabajo futuro (ver [Planes y acceso de pago](#planes-y-acceso-de-pago)).
- **Fuera de la v1:** notificaciones push, iOS, publicación en Google Play y un SMTP propio para los correos de Supabase (ver "Pendientes antes de producción" en el roadmap).

## API

La API de Express (`api/`) **solo hace lo que necesita secretos o servicios externos**: por ejemplo, geocodificación, la búsqueda con IA o el webhook de la pasarela de pago. Todo lo demás va directo a Supabase desde la app, protegido por RLS.

- **Autenticación.** Es solo la de Supabase; la API no tiene login, usuarios ni tokens propios:
  - la app manda en `Authorization: Bearer` el access token de su sesión;
  - `requireAuth` lo verifica con `getClaims()` contra las claves públicas del proyecto;
  - con ese mismo token crea el cliente de Supabase de la petición, así RLS aplica igual que desde la app.
- **Sin `service_role`** en rutas con usuario. Solo se usa donde no hay usuario o en el cobro: el webhook de pagos y la pasarela demo.
- **Errores.** Mismo contrato que la base: `{ code, details }`, con el código en MAYÚSCULAS y los datos en JSON como texto. La app los traduce con `translateError`, y todo código nuevo necesita su traducción en `common`.
  - Códigos base: `UNAUTHORIZED`, `VALIDATION_FAILED`, `NOT_FOUND` e `INTERNAL`.
- **Entrada.** Se valida con zod mediante `validate(source, schema)`.

Está desplegada en Render (`https://prop-api-mmu3.onrender.com`, plan gratuito: se duerme tras 15 minutos sin uso y el primer request tarda cerca de un minuto). Cómo correrla y desplegarla: [api/README.md](api/README.md).

## Planes y acceso de pago

Publicar propiedades es gratis. La parte de pago (contratos, pagos, tickets, bitácora y gestores) requiere un plan, y el precio depende de cuántas propiedades se gestionan:

| Plan | Propiedades | Mensual | Anual | Unidad adicional |
|---|---|---|---|---|
| Básico | 1 | ₡4.900 | ₡49.000 | No aplica |
| Pro | 3 | ₡9.900 | ₡99.000 | No aplica |
| Max | 6 | ₡16.900 | ₡169.000 | ₡2.500/mes o ₡25.000/año |

- **Qué se gestiona.** El propietario elige qué propiedades incluye (`properties.is_managed`). Puede tener más propiedades creadas o publicadas de las que su plan cubre.
- **Límite.** El trigger `properties_check_unit_limit` impide marcar más propiedades que las unidades del plan más las adicionales contratadas (`subscriptions.extra_units`). Desmarcar siempre se permite.
- **Vigencia.** Una suscripción está vigente si está `activa` y lleva menos de 7 días vencida (período de gracia). Se define solo en `owner_active_units`.
- **Bloqueo.** Es por propiedad y solo afecta a las escrituras. Si una propiedad no está incluida o su plan no está vigente, nadie crea ni edita nada en su parte de pago: ni el dueño, ni los gestores, ni el inquilino. Todo lo existente se sigue leyendo; queda congelado, no se pierde.
  - Se implementa con políticas `restrictive`, que se suman a las existentes sin modificarlas, y con `is_property_active` dentro de `report_payment`.
- **Sin cambios de estado al vencer.** Cuando la suscripción vence, nadie desmarca las propiedades; al renovar, vuelven activas las mismas.
- **Reseñas.** No se bloquean, para que un propietario no pueda evitar una reseña negativa dejando vencer su plan.
- **Separación de preguntas.** Esta verificación está separada de `has_property_permission`: una responde quién eres; la otra, si la propiedad está pagada.
- **Compra de un plan.** El monto nunca lo manda el cliente; el flujo es:
  1. La app llama a `POST /checkout` de la API (plan, unidades adicionales y método: `tarjeta` o `sinpe_movil`).
  2. La API llama a `create_checkout` con el JWT del propietario: valida el plan, que las unidades adicionales las admita y que cubra lo que ya gestiona (`PLAN_BELOW_MANAGED`), y registra una `transactions` pendiente con `plan_id`, `extra_units` y el monto.
  3. La pasarela (`PaymentGateway`) crea el cobro y devuelve dónde pagarlo. Los datos de tarjeta los captura ella, no Prop. En la v1 es la **pasarela demo** (`PAYMENT_GATEWAY=demo`): llama a `complete_checkout` en el momento y devuelve `prop://plans`, así que la app vuelve a Planes con el plan activo sin pasar por el paso 4.
  4. Al pagar, la pasarela avisa a `POST /webhooks/payments`, que llama a `complete_checkout` (solo `service_role`, idempotente): marca la transacción `completado` o `fallido` y, si se pagó, crea la suscripción.
  - **Renovar el mismo plan** suma el período al final del actual. **Cambiar de plan** cancela el actual y empieza hoy, sin prorrateo.
  - `create_checkout` y `complete_checkout` no pasan por las políticas de `is_property_active`: no escriben en la parte de pago, sino en el cobro.

## Datos semilla y pruebas

- **Catálogos reales** (`plans`, `property_manager_roles`, `admin_divisions`): van por migración.
- **Divisiones territoriales.** `admin_divisions` es un catálogo genérico por país (`country_code`, `level`, `code`, `name`, `parent_id`). En Costa Rica, los niveles 1, 2 y 3 son provincia, cantón y distrito, con los códigos oficiales del IGN. Agregar un país es insertar sus filas en una migración nueva; el nombre de cada nivel lo traduce la app. Cada `locations` guarda la división elegida en `admin_division_id` y conserva los campos de texto como copia legible de la dirección.
- **Datos de prueba**: [supabase/scripts/seed_test_data.sql](supabase/scripts/seed_test_data.sql) crea 5 cuentas, una suscripción Pro anual para el propietario y algunas ubicaciones de la Zona Sur. Se ejecuta una vez en el SQL Editor y no duplica datos si se repite. No es una migración: no debe llegar a producción.

  | Correo | Rol |
  |---|---|
  | `propietario@prop.test` | propietario |
  | `inquilino@prop.test` | inquilino |
  | `buscador@prop.test` | inquilino, sin contrato en ningún escenario |
  | `mantenimiento@prop.test` | gestor |
  | `coadmin@prop.test` | gestor |

  Contraseña de todas: `Prueba123!`.
- **Escenario de los inicios**: [supabase/scripts/seed_home_scenario.sql](supabase/scripts/seed_home_scenario.sql) se ejecuta después del anterior. Crea propiedades, un contrato activo con pagos (uno atrasado y uno por confirmar), dos tickets y asignaciones de gestores, para que cada cuenta vea su inicio con datos. Al inicio del archivo dice qué debe ver cada cuenta; al final trae, comentados, el bloque para ver el inquilino sin contrato y la limpieza.
- **Test de RLS**: [supabase/tests/verify_rls.sql](supabase/tests/verify_rls.sql).
  - Se pega completo en el SQL Editor y se ejecuta.
  - Usa las cuentas de prueba, crea sus propios datos y los descarta al terminar.
  - El resultado sale como un error final, "Resultados RLS", con un `PASS` o `FAIL` por caso.
  - Conviene ejecutarlo tras cada cambio de políticas.

## Storage

Dos buckets públicos en lectura, con escritura restringida por políticas:

- `property-photos/{property_id}/{archivo}`: cada foto va con su miniatura, `{archivo}-thumb.jpg` (unos 480 px), que es la que descargan las listas. La tabla `property_photos` guarda solo la URL de la original.
- `profile-photos/{user_id}/{archivo}`: cada foto lleva un nombre nuevo (así la caché no muestra la anterior) y la anterior se borra; cada usuario borra solo en su carpeta.

Y uno privado, cuyo contenido se sirve con URLs firmadas:

- `ticket-attachments/{ticket_id}/{archivo}`

Respetar esa estructura de carpetas: las políticas de acceso validan permisos leyendo el primer segmento de la ruta.

## Convención de commits

```
type (where): title

- Punto descriptivo
- Otro punto descriptivo
```

En inglés.