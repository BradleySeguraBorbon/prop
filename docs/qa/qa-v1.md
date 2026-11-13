# QA — Versión 1.0

Registro de los bugs y correcciones encontrados al probar la app antes de la versión 1.0 (etapa 34 del [roadmap](../roadmap-app.md)). Cada reporte de prueba se convierte en un ítem con ID, se clasifica por prioridad y se marca al corregirlo, de modo que cualquiera (desarrollador o IA) puede ver qué falta, qué se decidió y qué se descartó.

## Cómo usar este archivo

1. **Registrar:** el reporte se pega tal cual en la *Bandeja de entrada*, sin formato.
2. **Clasificar:** se pasa a un ítem en la sección que corresponde y se borra de la bandeja.
   - **Requiere decisión:** cambia reglas de negocio, el diseño o el alcance. Se anotan las opciones y una recomendación, y no se implementa hasta que el equipo decida; la decisión queda escrita en el ítem.
   - **Por corregir:** según prioridad (Bloqueante, Importante, Menor).
   - **Descartado:** no es bug o queda como trabajo futuro, con el motivo.
3. **Corregir:** primero los bloqueantes; después por pantalla, para tocar cada una una sola vez. Los menores van al final. Al terminar la corrección, el ítem sigue `[ ]` con la marca *(por verificar)*.
4. **Cerrar:** cuando el equipo verifica la corrección en la app, el ítem se marca `[x]` y se mueve al final de su sección, bajo *Resueltos*, como historial. Arriba quedan solo los pendientes.

## Convenciones

- **ID:** `QA-NN`, correlativo según el orden en que se registra (QA-01, QA-02…). Nunca se reutiliza ni se renumera, aunque el ítem cambie de sección o se descarte.
- **Formato:** `- [ ] **QA-NN — Pantalla › Detalle** (rol o cuenta de prueba): qué pasa y qué se espera.`
- **Commits:** citan el ID al final del título: `fix (app): keep the sign button above the nav bar (QA-07)`.
- **Base de datos:** si la corrección requiere una migración se marca *(migración)*; el `db push` a la base compartida lo hace una persona del equipo, nunca una IA.
- Las cuentas de prueba salen de `supabase/scripts/seed_test_data.sql` y `supabase/scripts/seed_home_scenario.sql`.

## Bandeja de entrada

_(vacía)_

## Requiere decisión

Opciones y recomendación de Claude. No se implementa hasta que el usuario decida.

_(ninguno)_

## Por corregir

### Bloqueante

Rompe un flujo de la defensa: login, pago, crash, datos que no cargan.

_(ninguno)_

### Importante

Funciona, pero mal: datos, navegación, teclado, safe area.

_(ninguno)_

**Resueltos**

- [x] **QA-03 — Tickets › Fotos** (todos): el campo de fotos de un ticket o avance solo abría la galería. Al tocar "+" ahora se elige "Tomar foto" o "Elegir de la galería"; si se negó el permiso, ofrece abrir los ajustes.
- [x] **QA-04 — Tickets › Registrar avance** (todos): el teclado tapaba el mensaje y el botón de la hoja. La hoja ahora baja hasta el mensaje y el botón al escribir. Causa del botón cortado: en Android, React Native reporta el alto del teclado sin la barra de navegación del sistema, que el teclado también cubre; `useKeyboardHeight` ahora la suma (afecta a todas las hojas y pantallas con campos).
- [x] **QA-05 — Perfil › Cerrar sesión** (todos): no siempre cerraba al primer toque, sin indicar que estaba cerrando. La fila muestra un indicador y queda bloqueada mientras cierra; si falla el cierre de Google, la sesión se cierra igual.
- [x] **QA-12 — Inicio › Recomendados para ti** (inquilino sin contrato): las tarjetas no respondían un momento después de deslizar: mientras el carrusel seguía en movimiento, el primer toque solo lo detenía. Ahora frena rápido y se detiene en cada tarjeta.
- [x] **QA-27 — Pagos › Tarjeta de un pago atrasado** (propietario): "Marcar pagado" se montaba sobre la etiqueta de estado. La tarjeta va en dos filas: el mes con la etiqueta a la derecha, y debajo el detalle con "Marcar pagado", bajo la etiqueta.
- [x] **QA-13 — Detalle de propiedad › Galería** (todos): costaba deslizar las fotos de lado porque el gesto competía con el scroll vertical. La galería es ahora un gesto propio (no un ScrollView horizontal): un poco de movimiento lateral la toma y el vertical se cede a la pantalla; en los extremos el arrastre se frena.
- [x] **QA-19 — Encabezados › Títulos cortados** (todos): títulos como "Solicitud de contrato" se cortaban porque el encabezado reservaba 84 px a cada lado. Ahora reserva 36 px (el botón de volver) y el título se achica hasta 80 % antes de cortarse.
- [x] **QA-30 — Perfil › El menú se movía al cargar** (todos): las métricas llegaban después y empujaban el menú, y quien tocaba rápido presionaba otra opción. Las casillas aparecen desde el inicio con "–" hasta que llegan los números.
- [x] **QA-17 — Proyecto › Análisis de seguridad**: revisión enfocada, sin hallazgos graves ni cambios de código.
  - **API:** todas las rutas con usuario exigen el JWT de Supabase (`getClaims`) y consultan con ese token, así que RLS aplica igual que desde la app; la secret key solo se usa en el webhook y en la pasarela demo. Entradas validadas con zod, también la respuesta de la IA. Webhook con secreto comparado en tiempo constante. Límite por usuario en IA (10/min) y geocodificación (30/min). Errores 500 sin detalles internos. CORS abierto es aceptable: la API usa tokens Bearer, no cookies.
  - **Base:** las 20 tablas tienen RLS; todas las funciones `security definer` fijan `search_path`; `complete_checkout` solo para `service_role` y `create_checkout` solo para `authenticated`; los usuarios solo editan nombre, apellido, teléfono y foto (grants por columna). Storage: fotos de propiedades y de perfil públicas para leer y escritura limitada al dueño; adjuntos de tickets privados y solo para los participantes, con plan vigente.
  - **Riesgos aceptados para la v1:** (1) la pasarela demo activa planes sin cobrar: en producción `PAYMENT_GATEWAY` va vacío hasta integrar la real; (2) el límite de uso vive en memoria, válido con una sola instancia de Render; (3) nombre, teléfono y correo del dueño de una propiedad publicada son visibles sin sesión, a propósito, porque son el contacto del catálogo.

### Menor

Textos, espaciados, detalles visuales.

- [X] **QA-37 — Mi contrato › Encabezado superior duplicado al entrar** (propietario; no se ha visto en otros roles): al entrar a un contrato, justo después de cargar, se ven por un breve momento dos elementos a la vez en la parte superior: uno que se mantiene mientras aparece el otro. Se espera que solo se vea uno, sin parpadeo ni superposición durante la carga. *(por verificar)* Causa probable: la banda compacta calcula cuándo aparecer con el alto de la banda completa y el suyo; si se medía primero la compacta, el rango quedaba mal y se veía encima de la completa hasta medir la otra. Ahora permanece invisible hasta tener ambas medidas (`ContractOverview`).
- [X] **QA-38 — Inicio › Acceso a la búsqueda** (inquilino con y sin contrato) *(por verificar)*: la búsqueda era poco visible: con contrato, "Buscar" era la acción rápida más apagada (tono neutro); sin contrato, el acceso directo era "Mapa", que abre la misma pantalla. *Decidido:* en ambos inicios, "Buscar" (lupa) es una acción rápida con el estilo normal. Con contrato: Tickets · Bitácora · Reseñas · Buscar. Sin contrato: Buscar · Guardados · Historial · Reseñas (Buscar reemplaza a Mapa; el mapa sigue a un toque con el selector lista/mapa de la búsqueda). Sin contrato, además queda el enlace grande de la tarjeta de arriba. Pendiente de decidir: ahí Historial y Reseñas llevan a la misma pantalla.

**Resueltos**

- [x] **QA-07 — Perfil › Ajustes, QA-14 — Perfil › "Editar perfil" repetido y QA-16 — Perfil › Acceso a Notificaciones** (todos): el menú de perfil queda con Ajustes y Cerrar sesión (Editar perfil sigue bajo el nombre; Notificaciones es una pestaña). Ajustes queda con Mi plan (solo propietario), Idioma y Cerrar sesión.
- [x] **QA-08 — Perfil y registro › Teléfono** (todos): el número se formatea mientras se escribe (`8888 8888`) en el registro, completar perfil y editar perfil; solo dígitos, máximo 8, y si se pega con `+506` lo quita.
- [x] **QA-10 — Mi contrato › Contraparte** (inquilino y propietario): el nombre de la banda no decía quién era. La banda completa muestra el rol sobre el nombre, y la compacta lo antepone a la propiedad ("Inquilino · Apartamento centro").
- [x] **QA-15 — Inicio › Avatar** (todos): salían las iniciales aunque hubiera foto de perfil; ahora muestra la foto.
- [x] **QA-22 — Inicio › Contador de notificaciones** (propietario y gestor): ahora es rojo, como en la barra de pestañas.
- [x] **QA-28 — Inicio › Avatar abre Perfil** (todos): al tocar la foto o las iniciales del inicio se abre la pestaña Perfil.
- [x] **QA-29 — Tickets › Detalle en una sola tarjeta** (todos): el reporte y su atención van en una tarjeta, con un separador ligero como en la lista; el responsable tiene más ancho que la fecha. Los avatares muy pequeños usan iniciales, no la foto.
- [x] **QA-21 — Detalle de propiedad › "Ver más"** (todos): aparecía siempre. Ahora solo si la descripción pasa de 4 líneas (componente `ExpandableText`, que mide el texto completo), en la vista pública y la de gestión.
- [x] **QA-23 — Notificaciones › Título de tickets** (todos): decía "Novedad en #1". Ahora nombra el ticket ("Novedad en «Fuga en el baño»") y el número va en el texto; también al cambiar el estado. Solo cambiaron las traducciones.
- [x] **QA-24 — Tickets › "Responder #1"** (todos): las hojas dicen "Responder ticket #1" y "Registrar avance del ticket #1".
- [x] **QA-26 — Barra de pestañas › "Notificaciones" cortado** (todos): la etiqueta se achica para caber en vez de cortarse; el nombre se mantiene (es el del mockup).
- [x] **QA-31 — Avatares › Foto de perfil de otros usuarios** (todos): los avatares de 40 px o más muestran la foto si la hay: banda del contrato, solicitudes enviadas y de reactivación, historial, dueño en el detalle público, inquilino en el detalle de gestión y búsqueda por correo. Los pequeños (bitácora, responsable de ticket) siguen con iniciales.
- [x] **QA-06 — Notificaciones › Botón "Marcar leídas"** (todos): era solo texto de enlace. Ahora es un chip claro con ícono de doble check, efecto al presionar y un indicador mientras marca.
- [x] **QA-11 — Bienvenida › Selector de idioma** (sin sesión): chip con el ícono de idioma y el código ("ES") arriba a la derecha de la bienvenida; abre la misma hoja de idioma de Ajustes. No está en el mockup `prop_splash`.
- [x] **QA-32 — Historial de contratos › Fecha de cancelación** (inquilino y propietario): si el contrato terminó antes de la fecha pactada, la tarjeta agrega "Terminó el …" sin reemplazar las fechas pactadas.
- [x] **QA-33 — Inicio › Marca de la app** (todos): fila de marca arriba de los inicios: el logo sobre su recuadro de color de marca y "Propik" a la izquierda, y el avatar a la derecha; debajo, el saludo y el título. No está en los mockups `prop_home_*`.
- [x] **QA-34 — Inicio › Botones de la tarjeta del alquiler** (inquilino con contrato): "Ver contrato" se partía en dos líneas; los botones pasan a "Contrato" y "Pagos".
- [x] **QA-35 — Pagos › "Fecha en que pagaste" cortado** (inquilino): la etiqueta pasa a "Fecha de pago".
- [x] **QA-18 — Búsqueda › Búsqueda por texto y limpiar filtros** (buscador): la búsqueda por texto (IA) queda siempre a la vista sobre los filtros, sin botón para abrirla, y el chip "Limpiar filtros" (visible con algún filtro activo) vuelve al estado inicial: sin filtros, texto vacío y, en el mapa, todo el país.
- [x] **QA-36 — Bienvenida › Frase de la app** (sin sesión): no mencionaba la gestión. Ahora: "Gestiona y da seguimiento a tu alquiler, todo en un solo lugar" (sirve a inquilinos y propietarios).
- [x] **QA-20 — Splash › Contraste del logo** (todos): el techo inferior casi no se distinguía en blanco sobre el fondo de marca. El logo no cambia; el splash muestra el logo en color de marca sobre un círculo blanco, como la bienvenida (generado por `npm run icons`).

## Descartado

No es bug o queda como trabajo futuro, con el motivo.

- [x] **QA-01 — Tickets › Avance en un ticket resuelto** (gestión): se puede registrar un avance en un ticket resuelto y, con "En progreso", el ticket se reabre. *Decidido: se mantiene*, porque reabrir es válido si el problema vuelve.
- [x] **QA-02 — Tickets › Editar datos** (propietario): el propietario (y el gestor con permiso `tickets`) puede editar los datos de cualquier ticket y registrar avances mientras el contrato esté activo; el inquilino, solo los tickets que reportó y mientras sigan abiertos. *Decidido: se mantiene.*
- [x] **QA-25 — Tickets › Editar el propio ticket** (inquilino): el inquilino solo edita el ticket que reportó mientras está *Abierto*; después solo responde. *Decidido: se mantiene* (no repudio); la evidencia que falte se adjunta en una respuesta, que acepta fotos.
- [x] **QA-09 — Mi contrato › Barra superior** (inquilino y propietario): al bajar y subir rápido aparecía una línea en la barra superior y la barra de estado se veía blanca. *Decidido: se descarta*: no se pudo precisar el caso ni reproducirlo.
