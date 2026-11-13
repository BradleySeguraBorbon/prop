# Prop: cliente móvil

La app se llama **Propik**. "Prop" es el nombre en clave del proyecto (repo, carpetas, `slug`, esquema `prop://`); el nombre comercial está en lo que ve el usuario: `name` en `app.json`, el paquete `com.propik.app` y la clave `appName` de i18n (`common`), que los textos traducidos insertan con `$t(common:appName)`.

Cliente en React Native + Expo (Expo Router). El modelo de datos, los roles, RLS y los planes están en el [README raíz](../README.md). Este documento define **qué pantallas existen, dónde van y quién puede hacer qué en cada una**.

## Desarrollo

Expo SDK 57. Todos los comandos se ejecutan dentro de `app/`.

La app usa un **development build** (`expo-dev-client`), no Expo Go: el mapa (MapLibre) tiene código nativo que Expo Go no incluye. Para compilar localmente se necesita Android Studio con el SDK de Android y el JDK 17.

```bash
npm install
cp .env.example .env        # completar la URL y la publishable key de Supabase, y la URL de la API
npx expo run:android        # compila e instala el development build (teléfono por USB o emulador)
npx expo start              # el día a día: con la app ya instalada, abre el servidor de JS
npx expo install <paquete>  # siempre en lugar de npm install, para respetar la versión del SDK
npx tsc --noEmit            # typecheck antes de dar algo por terminado
```

- **Cuándo recompilar:** solo hace falta volver a correr `npx expo run:android` al agregar una librería con código nativo o al cambiar `app.json`. Los cambios de JS y TS se ven al instante con `npx expo start`.
- **La carpeta `android/` se genera** (`npx expo prebuild`) y está en `.gitignore`: nunca se edita a mano. Lo nativo se configura en `app.json` y los plugins.
- **Paquete:** `com.propik.app` (Android e iOS). Se puede cambiar mientras la app no esté publicada en una tienda; después ya no. Si se cambia, hay que crear en Google Cloud los clientes OAuth Android del nuevo paquete (uno por SHA-1: el de debug y el de EAS) y regenerar `android/` con `npx expo prebuild --clean`.

### Logo e íconos

El logo vive en [assets/brand/](assets/brand): `logo.svg` (símbolo en blanco) y `logo-mono.svg` (silueta para el ícono monocromo de Android). Todo lo demás se genera:

```bash
npm run icons   # icon, ícono adaptable de Android (fondo, frente y monocromo), splash (logo sobre un círculo blanco) y favicon en assets/images/
```

Los colores del fondo salen de la marca del tema (`src/theme/tokens.ts`). Para **cambiar el logo**: reemplazar los dos SVG, actualizar los trazos del componente `Logo` (`components/ui/Logo.tsx`, que usan la bienvenida y los inicios), correr `npm run icons` y recompilar: los íconos y el splash son nativos.

### Compilar con EAS

[eas.json](eas.json) define tres perfiles: `development` (development build, APK), `preview` (APK para instalar y probar) y `production` (AAB para Google Play). Las variables `EXPO_PUBLIC_*` van en `eas.json`, porque `.env` no se sube a EAS (está en `.gitignore`). Son valores públicos (la publishable key de Supabase, el client ID web de Google y la URL de la API); la secret key nunca va aquí.

```bash
npx eas-cli@latest login                          # cuenta de Expo
npx eas-cli build:configure                       # solo la primera vez: agrega el projectId a app.json
npx eas-cli build -p android --profile preview    # genera el APK; el enlace o el QR salen al terminar
```

- `EXPO_PUBLIC_API_URL` en `eas.json` apunta a la API en Render (`https://prop-api-mmu3.onrender.com`). Si el servicio cambia de URL, actualizarla en los tres perfiles.
- **Google Sign-In en el APK:** el keystore de EAS tiene su propio SHA-1 (`npx eas-cli credentials -p android`). Hay que crear en Google Cloud otro cliente OAuth **Android** con `com.propik.app` y ese SHA-1.
- Tras cambiar el nombre, el paquete, los íconos o el splash, la carpeta `android/` local se queda con lo anterior: `npx expo prebuild --clean` y recompilar. EAS genera la suya en cada build.

Tipos del esquema, que se regeneran tras cada migración. Se ejecuta desde la raíz del repo:

```bash
npx supabase gen types typescript --linked > app/src/types/database.ts
```

Correrlo desde Bash (Git Bash en Windows), no desde PowerShell: su `>` guarda el archivo en UTF-16 y rompe el lint.

[AGENTS.md](AGENTS.md) contiene las reglas de Expo para agentes de IA: consultar la documentación de la versión exacta del SDK y usar `npx expo install`.

## Fuentes de diseño

- **Mockups**: [docs/mockups/HTML](../docs/mockups/HTML). Cada archivo es una pantalla. Son la referencia visual.
- **Tokens de diseño**: [docs/mockups/prop-design-tokens.ts](../docs/mockups/prop-design-tokens.ts). Se trasladan a `src/theme/`.
- **Si un mockup contradice el esquema o este documento, mandan el esquema y este documento.** Ver [Diferencias con los mockups](#diferencias-con-los-mockups).

## Estructura

```
src/
  app/              Rutas (Expo Router). Solo pantallas delgadas: leen parámetros y componen features.
  features/<dominio>/
    components/     Componentes del dominio, incluidas las variantes por rol y los modales
    hooks/          Consultas y mutaciones del dominio
    api.ts          Acceso a Supabase o a la API de Express
  components/ui/    Componentes visuales compartidos, sin lógica de negocio
  lib/              Cliente de Supabase y utilidades
  theme/            Tokens de diseño
  types/            Tipos generados del esquema (supabase gen types)
```

Reglas:

- **Rutas, archivos y código en inglés; textos visibles siempre por i18n** (ver [Idiomas](#idiomas-i18n)). Por ejemplo, la ruta `contracts/[id]/logbook` muestra `t('logbook.title')`, que es "Bitácora" o "Logbook".
- **En `src/app/` solo van rutas.** Expo Router convierte cualquier archivo de esa carpeta en una pantalla.
- **Una ruta por pantalla, aunque cambie según el rol.** La ruta elige qué componente mostrar.
- **Los modales son componentes de su feature, no rutas.**
- **La UI no reimplementa permisos.** Oculta lo que el usuario no puede hacer, pero la regla real está en RLS. Si hace falta saber si el usuario tiene un permiso, se llama a `has_property_permission` por RPC.

## Tema y componentes

Hoy la app solo tiene modo claro (`userInterfaceStyle: "light"`), pero está preparada para el modo oscuro:

- **Colores y sombras se leen del tema activo**, con `useTheme()` o `useStyles(createStyles)`. Nunca se importan de `theme/tokens.ts`; ESLint lo impide fuera de `src/theme/`.
- **Radios, espaciados y fuentes son iguales en ambos modos** y se importan directo de `@/theme`.
- **Estilos que dependen del tema:**
  ```tsx
  const createStyles = ({ colors }: Theme) => StyleSheet.create({ card: { backgroundColor: colors.surface.card } });
  // dentro del componente:
  const styles = useStyles(createStyles);
  ```
- **Para agregar el modo oscuro**, se siguen los pasos documentados en `theme/ThemeProvider.tsx`. Las pantallas no se tocan.

Convenciones de componentes:

- Los de `components/ui/` se importan desde el barrel: `import { Button, Text } from '@/components/ui'`.
- **Un archivo por componente** mientras sea pequeño. Si supera ~150 líneas, pasa a una carpeta con `Component.tsx`, `Component.styles.ts` e `index.ts`.
- **Un hook por acción** en `features/<dominio>/hooks/` (`useLogin`, `useRegister`, `useSignOut`). La pantalla solo llama al hook y renderiza.
- **Área segura y teclado:** toda pantalla va dentro de `Screen` y todo modal dentro de `Sheet`; ninguna pantalla calcula márgenes por su cuenta.
  - Pantalla con banda de color arriba (Gestión de contrato, Panel de propiedades): `<Screen bleedTop>`. La banda pasa detrás de la barra de estado y suma `useSafeAreaInsets().top`; `Screen` cubre el borde inferior y el teclado.
  - Dentro de las pestañas se omite el borde `bottom`, que ya cubre la barra de pestañas.
  - En Android la app va de borde a borde y `KeyboardAvoidingView` no evita el teclado: `Screen` y `Sheet` usan su alto (`useKeyboardHeight`).
- **Íconos:** Tabler Icons, los mismos de los mockups (`ti ti-eye` → `IconEye`). Cada uno se agrega en `components/ui/icons.ts` y se importa desde `@/components/ui`. ESLint impide importar el paquete completo, que pesa varios MB.
- **Formularios:** `react-hook-form` + `zod`, con el esquema en `features/<dominio>/schemas.ts`. Los mensajes de error del esquema son claves de i18n (`'validation.required'`), y la pantalla los traduce con `useFieldError()` de `@/lib/forms`. Ejemplo completo: `(auth)/register.tsx`.
- **Errores de la base y de la API:** se traducen con `translateError(error)` de `@/lib/errors`.
- **API de Express:** se llama con `apiFetch(path, { method, query, body })` de `@/lib/api`, desde el `api.ts` de la feature.
  - Manda el token de la sesión de Supabase y lanza los errores con la misma forma que la base.
  - La URL sale de `EXPO_PUBLIC_API_URL`: en el teléfono es la IP de la PC, no `localhost` (ver [api/README.md](../api/README.md)).
  - Solo se usa para lo que la API resuelve (secretos o servicios externos); lo demás va directo a Supabase.
- **Mapas:** `MapView` y `MapMarker` de `@/components/ui`, con tipos propios (`LatLng`, `MapBounds`, `MapViewport`) que no dependen del proveedor.
  - Hoy los implementa MapLibre con los mapas de OpenFreeMap, sin clave ni costo. El estilo se puede cambiar con `EXPO_PUBLIC_MAP_STYLE_URL`.
  - ESLint impide importar la librería fuera de `components/ui/map/`. Para pasar a Google Maps se reescribe solo esa carpeta con la misma interfaz.
  - Los movimientos del mapa llegan por `onViewportChange` (centro, zoom y bordes visibles), y la cámara se mueve por ref (`moveTo` y `fitBounds`).
- **Sesión:** `useAuth()` de `features/auth/AuthProvider` devuelve `session` y `profile`, con el rol. Los guards de `src/app/_layout.tsx` redirigen solos al entrar o salir; ninguna pantalla navega manualmente tras el login. Una cuenta nueva de Google (`profile.role_selected = false`) solo ve `complete-profile` hasta completar su perfil.

## Idiomas (i18n)

Idiomas: español (`es`, por defecto) e inglés (`en`). Se usan `i18next` + `react-i18next` para las traducciones y `expo-localization` para detectar el idioma del teléfono. El usuario puede cambiarlo en Ajustes, y la preferencia se guarda en el dispositivo.

```
src/
  features/<dominio>/i18n/es.json, en.json   ← cada feature es dueña de sus textos
  lib/i18n/
    index.ts                                 ← configuración y registro explícito de namespaces
    common.es.json, common.en.json           ← solo lo que comparten 2+ features
```

Reglas:

- **El español va en tuteo** ("Inicia sesión", "¿No tienes cuenta?"), aunque los mockups usen voseo.
- **Ningún texto visible queda fijo en el código**, tampoco los títulos de pantallas ni los mensajes de error.
- **Toda clave existe en `es` y en `en`.** Las claves van en `camelCase` y se agrupan por pantalla, por ejemplo `tickets.detail.title`.
- **Los namespaces se registran de forma explícita en `lib/i18n/index.ts`**, y su tipo en `lib/i18n/i18next.d.ts`. Una feature nueva agrega ahí su línea en ambos archivos. Las claves quedan tipadas: una clave inexistente falla en el typecheck.
- **Los valores de enums nunca se muestran tal cual.** Cada uno tiene su clave: `payments.status.pendiente` es "Pendiente" en `es` y "Pending" en `en`.
- **Montos y fechas se formatean con `Intl` según el idioma activo.** Ningún formato va escrito a mano.
- **La bitácora se traduce por código.** Cada `event_code` es una clave, por ejemplo `logbook.events.payment.paid` → "Pago registrado: {{month}}", que se completa con `event_data`. Si la fila no tiene código (eventos manuales o anteriores a los códigos), se muestra su `title`.
- **Los errores de la base se traducen por código.** `error.message` trae el código (por ejemplo `PLAN_UNIT_LIMIT`) y `error.details` sus datos en JSON. Viven en `common` bajo `errors.<CODIGO>`, y uno desconocido muestra un error genérico.

## Navegación por rol

Las pestañas cambian según `users.role` y, en el caso del inquilino, según si tiene un contrato activo:

| Rol | Pestañas |
|---|---|
| Propietario | Inicio · Propiedades · Notificaciones · Perfil |
| Gestor | Inicio · Propiedades · Notificaciones · Perfil |
| Inquilino con contrato activo | Inicio · Contrato · Notificaciones · Perfil |
| Inquilino sin contrato | Inicio · Guardados · Notificaciones · Perfil |

La búsqueda se abre desde los dos inicios del inquilino (con y sin contrato); no es una pestaña.

## Pantallas

Permisos: `contrato`, `pagos` y `tickets` son los del subrol del gestor. El propietario los tiene todos. "Gestor" sin permiso indica cualquier gestor activo de la propiedad.

### Global y acceso

| Pantalla | Ruta | Mockup | Quién |
|---|---|---|---|
| Bienvenida (splash) | `(auth)/welcome` | `4. Login/prop_splash` | Sin sesión. Iniciar sesión, crear cuenta o Google, y un selector de idioma arriba (estos dos no están en el mockup) |
| Inicio de sesión | `(auth)/login` | `4. Login/prop_login` | Sin sesión. Correo o Google |
| Registro | `(auth)/register` | `4. Login/prop_registro` | Sin sesión. Rol: inquilino, propietario o gestor |
| Recuperar contraseña | `(auth)/forgot-password` | Sin mockup | Sin sesión. Pide el correo y envía el enlace; siempre responde "revisa tu correo" |
| Nueva contraseña | `reset-password` | Sin mockup | Se abre con el enlace del correo (`prop://reset-password?code=…`). Ruta fuera de los guards de sesión: canjear el código crea una sesión de recuperación |
| Cuenta confirmada | `confirm-email` | Sin mockup | Se abre con el enlace del correo de registro (`prop://confirm-email?code=…`). Ruta fuera de los guards de sesión. Si el canje funciona, entra a la app; si falla (otro dispositivo, enlace vencido o usado), la cuenta igual quedó confirmada y lleva al login |
| Completar perfil | `complete-profile` | Sin mockup: el de `4. Login/prop_registro` sin correo ni contraseña | Cuenta de Google sin rol elegido (`role_selected = false`). Rol, nombre, apellido (precargados de Google) y teléfono, con `set_initial_role`. Comparte `ProfileFields` con el registro |
| Inicio | `(tabs)/index` | `0. Global/Home/*` (4 variantes) | Todos. Variante por rol y por contrato activo. Arriba, la marca (logo y nombre) y el avatar, que abre Perfil. El inquilino sin contrato ve arriba su solicitud de contrato más reciente (y un enlace a las demás, en Notificaciones) |
| Notificaciones | `(tabs)/notifications` | `0. Global/prop_notificaciones` | Todos. Las de los últimos 7 días, en hoy y esta semana; tocar una la marca leída y abre su pantalla. Las invitaciones a gestionar se responden ahí. La pestaña, los inicios y la campana del panel muestran las no leídas |

### Descubrimiento

| Pantalla | Ruta | Mockup | Quién |
|---|---|---|---|
| Búsqueda (lista y mapa) | `search` | `prop_busqueda`, `prop_busqueda_mapa` | Inquilino. Una pantalla con un selector entre lista y mapa; `?view=map` abre en el mapa. Filtros y mapa usan `search_properties`. Arriba, siempre visible, la búsqueda por texto con IA (sin mockup): la API interpreta el texto y los filtros reemplazan a los actuales; "cerca de un lugar" agrega un chip removible con radio de 2 km. Con algún filtro activo aparece "Limpiar filtros", que vuelve al estado inicial (sin filtros ni texto y, en el mapa, todo el país). Requiere sesión |
| Detalle de propiedad | `properties/[id]` | `prop_detalle_propiedad` | Cualquiera, para propiedades publicadas. "Contactar propietario" abre un modal con los canales de contacto (ver abajo) |
| Guardados | `(tabs)/saved` | `prop_lista_favoritos` | Inquilino |

Contacto con el propietario: la app no tiene chat. El modal lista los canales disponibles del dueño; hoy son WhatsApp (abre la app de WhatsApp con su teléfono) y correo (leído con `get_user_emails`). Cada canal es una entrada de una lista, así que agregar otro no cambia el modal. Si un canal no tiene dato (por ejemplo, un dueño sin teléfono), no se muestra.

### Propiedades

| Pantalla | Ruta | Mockup | Quién |
|---|---|---|---|
| Panel de propiedades | `(tabs)/properties` | `prop_panel_propiedades`, `prop_panel_propiedades_gestor` | Propietario: las suyas. Gestor: las asignadas, y arriba sus invitaciones pendientes para aceptar o rechazar |
| Detalle (gestión) | `properties/[id]` | `prop_detalle_propiedad_propietario` | Dueño y gestores. Misma ruta que el detalle público, con otra variante |
| Publicar propiedad | `properties/new` | `prop_publicar_propiedad_formulario` | Propietario. Gratis, sin plan. Provincia, cantón y distrito salen del catálogo `admin_divisions`. El mapa va primero en Ubicación (distinto del mockup): al marcar el pin, si la dirección está vacía se sugiere la del mapa (`/geocode/reverse`); nunca pisa lo escrito |
| Editar propiedad | `properties/[id]/edit` | `prop_editar_propiedad` | Solo el dueño |
| Administrar gestores | `properties/[id]/managers` | `prop_gestores_propiedad` + modal `prop_modal_asignar_gestor_propiedad` | Solo el dueño. Invitación por correo con `find_user_by_email` |

### Contrato (requiere plan: ver [Acceso de pago](#acceso-de-pago))

| Pantalla | Ruta | Mockup | Quién |
|---|---|---|---|
| Nueva solicitud de contrato | `properties/[id]/contract-new` | Sin mockup | `contrato`. Busca al inquilino por correo con `find_user_by_email(correo, 'inquilino')` (el inquilino da su correo al contactar al dueño) y propone los términos. El contrato se crea cuando el inquilino la acepta. Mientras está pendiente, el detalle de gestión muestra una tarjeta compacta que lleva a su detalle |
| Detalle de solicitud de contrato | `contracts/requests/[id]` | Sin mockup | Inquilino: aceptar o rechazar. `contrato`: cancelar. Muestra la propiedad, quién la envió y los términos |
| Gestión de contrato | `contracts/[id]`; el inquilino, en la pestaña `(tabs)/contract` | `prop_gestion_contrato_propietario`, `prop_gestion_contrato_inquilino` | Ver: inquilino, dueño y gestores. Editar detalles (modal `prop_modal_editar_detalles_contrato`, sin el estado), agregar evento (modal `prop_modal_agregar_evento`, sin selector de tipo) y menú ⋮ para finalizar o reactivar: `contrato` |
| Reactivar contrato | `contracts/[id]/reactivate` | Sin mockup | `contrato`. Envía una solicitud al mismo inquilino con los términos; el contrato vuelve a activo cuando la acepta |
| Seguimiento de pagos | `contracts/[id]/payments` | `prop_seguimiento_pagos_propietario`, `prop_seguimiento_pagos_inquilino` | Ver: inquilino y `pagos` (el gestor de mantenimiento no, y en el contrato le aparece bloqueado). Confirmar, rechazar o marcar pagado: `pagos`. Inquilino: solo avisar un pago (`report_payment`) |
| Tickets | `contracts/[id]/tickets` | `prop_tickets_propietario`, `prop_tickets_inquilino`, `prop_tickets_gestor` | Ver y crear: inquilino y `tickets`. El dueño filtra por los sin responsable; el gestor (también el coadministrador), por los asignados a él. `?filter=mine` abre la lista ya filtrada |
| Detalle de ticket | `contracts/[id]/tickets/[ticketId]` | `prop_detalle_ticket_propietario`, `prop_detalle_ticket_inquilino` | Mismos que la lista (ver abajo) |
| Bitácora | `contracts/[id]/logbook` | `prop_bitacora` | Ver: todos. Agregar evento: `contrato` |
| Reseñas | `contracts/[id]/review` | `prop_resenas` | Inquilino y dueño de un contrato finalizado, una sobre el otro, hasta 14 días después de que termina. La del otro se ve cuando ambos enviaron la suya o vence el plazo. El gestor ve la casilla bloqueada. Desde los inicios del inquilino, "Reseñas" lleva al historial, que marca las pendientes |
| Historial de contratos | `contracts/history` | `prop_historial_contratos_propietario`, `prop_historial_contratos_inquilino` | Propietario, inquilino y gestor |

Acciones dentro del detalle de ticket (el estado solo cambia al publicar una actualización, nunca con un update directo):

| Acción | Modal | Quién |
|---|---|---|
| Crear o editar ticket (título, categoría, prioridad, descripción, fotos) | `prop_modal_editar_ticket` | Crear: inquilino y `tickets`. Editar: `tickets`, o el inquilino que lo reportó mientras esté abierto (sin prioridad ni responsable) |
| Actualizar: estado, responsable, fecha, mensaje, fotos | `prop_modal_actualizar_ticket_propietario` | Dueño y coadministrador |
| Actualizar: estado, fecha, mensaje, fotos | `prop_modal_actualizar_ticket_gestor_mantenimiento` | Gestor de mantenimiento |
| Responder: mensaje y fotos | `prop_modal_actualizar_ticket_inquilino` | Inquilino |

### Cuenta y plataforma

| Pantalla | Ruta | Mockup | Quién |
|---|---|---|---|
| Perfil | `(tabs)/profile` | `prop_perfil` | Todos. Métricas según el rol, contacto, "Editar perfil" bajo el nombre y menú con Ajustes y "Cerrar sesión" |
| Editar perfil | `profile/edit` | `prop_editar_perfil` | Todos. Foto, nombre, apellido y teléfono; el correo y el rol no se cambian |
| Ajustes | `settings` | `prop_ajustes` | Todos. "Mi plan" (propietario), idioma y cerrar sesión. Queda como lugar para preferencias futuras (por ejemplo, modo oscuro) |
| Planes | `plans` | `prop_planes_propietario` | Propietario. Básico, Pro y Max con selector mensual/anual; muestra la suscripción vigente y lleva a la selección de propiedades |
| Selección de propiedades del plan | `plans/properties` | Sin mockup | Propietario. Marca y desmarca `is_managed`, hasta el límite del plan |
| Checkout | `checkout?planId=` | `prop_checkout` | Propietario. Plan, propiedades adicionales (solo Max), método y total. "Pagar" llama a `POST /checkout` de la API. Con la pasarela demo, el pago se aprueba al instante y la app vuelve a Planes con el plan activo |

## Acceso de pago

Contratos, pagos, tickets, bitácora y gestores **solo se escriben** en propiedades con `is_property_active(property_id) = true`: la propiedad está incluida en el plan y el dueño tiene una suscripción vigente. Si no se cumple, todo sigue siendo visible pero en solo lectura, y la app debe explicarlo en lugar de mostrar el error de RLS. Esto aplica también al inquilino. Las pantallas lo hacen con `InactivePlanNotice` (`features/subscriptions`): al propietario le pide renovar el plan; al inquilino y al gestor les explica que depende del propietario.

## Diferencias con los mockups

- **Planes**: los mockups comparan "Básico gratuito vs Pro". Los planes reales son Básico, Pro y Max, todos de pago y por cantidad de propiedades (ver el README raíz). Publicar es gratis y no es un plan. Como todos incluyen lo mismo, las tarjetas solo difieren en precio y propiedades; la lista de lo incluido va una vez, abajo. Se omitió "ver las reseñas que otros propietarios dejaron sobre un inquilino": las reseñas no dependen del plan.
- **Checkout**: sin los campos de tarjeta (número, vencimiento, CVV y nombre). Los captura la pasarela, nunca la app ni la API. "Se renueva automáticamente" tampoco se muestra: no hay cobro recurrente; el plan cubre un período y se renueva pagando de nuevo.
- **Planes del inquilino** (`prop_planes_inquilino`): **descartado**. El inquilino no paga nada por ahora, así que no tiene pantallas de planes ni de checkout.
- **Registro**: el selector de rol debe incluir **gestor**, además de inquilino y propietario. Hay dos mockups de registro; el vigente es el de `4. Login/`.
- **Ubicación en el formulario de propiedad**: el mapa va primero y, al marcar el pin, sugiere la dirección si está vacía. Lo demás del formulario se mantiene.
- **Panel y detalle de gestión**: sin datos en el esquema para "vistas", "Ver estadísticas" ni la calificación de la propiedad, así que no se muestran. "Destacar publicación" es de pago y lo activa el backend: queda fuera hasta el bloque de planes.
- **Gestores**: quitar el acceso borra la asignación (siempre se permite, con o sin plan); para volver a tenerlo se invita de nuevo.
- **Selección de propiedades del plan**: no tiene mockup. Se diseña siguiendo el estilo del panel de propiedades.
- **Tickets del gestor**: el enlace "Tickets asignados" y el acceso "Tickets" de su inicio no tienen pantalla propia, porque los tickets son por contrato. Llevan a Propiedades con el filtro "Con tickets" (`?filter=withTickets`), y desde cada propiedad, "Tickets" abre la lista en "Asignados a mí".
- **Accesos rápidos del inicio**: los de los mockups son una referencia inicial, no una regla. Son genéricos y se pueden cambiar libremente editando el arreglo que cada variante de inicio pasa a `QuickActions`. El acceso "Agenda" del gestor se descartó (no tenía pantalla) y lo reemplaza "Tickets".
- **Perfil y ajustes**: el rol no se cambia (el mockup sugiere activarlo desde soporte; aquí se usa otra cuenta). Quedan fuera por ahora cambiar contraseña, eliminar la cuenta, "Ayuda y soporte" y moneda (solo hay CRC). Las métricas del perfil cambian según el rol en lugar de "Estado de cuenta". El menú de perfil no repite "Editar perfil" ni "Notificaciones" (ya están el botón bajo el nombre y la pestaña), y Ajustes no repite "Editar perfil".
- **Inicios**: llevan arriba una fila de marca (logo y "Propik") con el avatar, que no está en los mockups.
- **Detalle de ticket**: el reporte, el responsable y la fecha van en una sola tarjeta, con un separador, en lugar de las dos del mockup.
- **Avatares**: los de 40 px o más muestran la foto de perfil si la hay; los muy pequeños (bitácora, responsable de ticket) usan las iniciales.
- **Notificaciones**: solo dentro de la app y por 7 días; sin push ni grupo "Anteriores". El contador se actualiza al cambiar de pestaña y al volver a la app, no en tiempo real.
