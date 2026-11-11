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

- Muchos headers, como "Solicitud de contrato" o "Detalles de Propiedad" por ejemplo, se cortan en "Solicitu...", o "Detalles de prop...". Corregir eso, ya sea disminuyendo letra, ajustando, o optando por la opción visualmente mejor y con buen manejo de usabilidad
- Logo de Propik no contrasta bien con el fondo en la pantalla de carga al iniciar la app, el techo inferior color verde agua no contrasta con el fondo
- En detalles de propiedad la opción de "Ver más" en descripción debe aparecer solo cuando la descripción es realmente más grande de lo que se puede mostrar, actualmente aparece siempre
- El indicador de número de notificaciones en el dashboard de mantenimiento, o en los que aparezca, debe ser rojo, igual que aparece en la navbar dicho número, no color azul como el principal de la app que se usa hoy en día
- En notificaciones, al registrarse un avance por ejemplo, le aparece al inquilino "Novedad en #1", eso no es user-friendly, debería decir "Novedad en Tiquet de Prueba", o similar
- Al responder un tiquet dice el header del modal dice "Responder #1", debería decir "Responder Ticket #1", igual en donde se haga referencia
- Al registrar un tiquet un inquilino, puede adjuntar la evidencia, pero si no la sube, luego no puede editar el tiquet, solo responder, esto después de que haya sido registrado un avance por el gestor de mantenimiento, lo cuál no está mal por el no repudio, pero tenemos que evaluar si deberíamos permitirle editar el tiquet que él mismo registró, o si mejor mantenerlo así

## Requiere decisión

Opciones y recomendación de Claude. No se implementa hasta que el usuario decida.

_(ninguno)_

## Por corregir

### Bloqueante

Rompe un flujo de la defensa: login, pago, crash, datos que no cargan.

_(ninguno)_

### Importante

Funciona, pero mal: datos, navegación, teclado, safe area.

- [ ] **QA-05 — Perfil › Cerrar sesión** (todos): no siempre cierra al primer toque. La fila del menú no muestra que está cerrando (sin indicador), así que parece que no respondió; se espera que dé respuesta inmediata y no se pueda tocar dos veces.
- [ ] **QA-09 — Mi contrato › Barra superior** (inquilino y propietario): al bajar y subir rápido aparece una línea en la barra superior y la barra de estado del sistema se ve blanca.
- [ ] **QA-12 — Inicio › Recomendados para ti** (inquilino sin contrato): después de hacer scroll, las tarjetas no responden a los toques durante un momento.
- [ ] **QA-13 — Detalle de propiedad › Galería** (todos): cuesta deslizar las fotos de lado; el gesto se confunde con el scroll vertical de la pantalla.
- [ ] **QA-17 — Proyecto › Análisis de seguridad**: revisión enfocada de la API (auth, validación, errores) y de las políticas RLS y funciones `security definer`; se corrige solo lo grave. *Decidido: revisión enfocada antes de la entrega.*

**Resueltos**

- [x] **QA-03 — Tickets › Fotos** (todos): el campo de fotos de un ticket o avance solo abría la galería. Al tocar "+" ahora se elige "Tomar foto" o "Elegir de la galería"; si se negó el permiso, ofrece abrir los ajustes.
- [x] **QA-04 — Tickets › Registrar avance** (todos): el teclado tapaba el mensaje y el botón de la hoja. La hoja ahora baja hasta el mensaje y el botón al escribir. Causa del botón cortado: en Android, React Native reporta el alto del teclado sin la barra de navegación del sistema, que el teclado también cubre; `useKeyboardHeight` ahora la suma (afecta a todas las hojas y pantallas con campos).

### Menor

Textos, espaciados, detalles visuales.

- [ ] **QA-06 — Notificaciones › Botón "Marcar leídas"** (todos): hoy es solo texto de enlace (como en el mockup `prop_notificaciones`) y no se ve como botón ni responde al toque. *Decidido: mejorar el estilo*: chip pequeño con ícono de check y efecto al presionar.
- [ ] **QA-07 — Perfil › Ajustes, QA-14 — Perfil › "Editar perfil" repetido y QA-16 — Perfil › Acceso a Notificaciones** (todos): las repeticiones venían del mockup `prop_perfil`. *Decidido:* quitar del menú de perfil las filas "Editar perfil" y "Notificaciones" (quedan el botón bajo el nombre y la pestaña), y quitar "Editar perfil" de Ajustes. Ajustes se mantiene con plan, idioma y cerrar sesión, para crecer después (por ejemplo, modo oscuro).
- [ ] **QA-08 — Perfil y registro › Teléfono** (todos): separar el número con un espacio mientras se escribe (`8888 8888`).
- [ ] **QA-10 — Mi contrato › Contraparte** (inquilino y propietario): bajo el título se ve un nombre sin explicar quién es. Agregar una etiqueta pequeña: "Propietario" o "Inquilino".
- [ ] **QA-11 — Bienvenida › Selector de idioma** (sin sesión): el idioma solo se cambiaba en Ajustes, con sesión. *Decidido:* botón pequeño arriba a la derecha de la bienvenida (por ejemplo "ES") que abre la misma hoja de idioma de Ajustes. No está en el mockup `prop_splash`.
- [ ] **QA-15 — Inicio › Avatar** (todos): arriba a la derecha salen las iniciales aunque el usuario tenga foto de perfil. Se espera la foto, como en Perfil.
- [ ] **QA-18 — Búsqueda › Limpiar filtros con IA** (buscador): después de una búsqueda con IA, que aplica varios filtros a la vez, solo se pueden limpiar uno por uno. "Limpiar filtros" hoy solo aparece cuando no hay resultados. Agregar un acceso visible para quitarlos todos.

## Descartado

No es bug o queda como trabajo futuro, con el motivo.

- [x] **QA-01 — Tickets › Avance en un ticket resuelto** (gestión): se puede registrar un avance en un ticket resuelto y, con "En progreso", el ticket se reabre. *Decidido: se mantiene*, porque reabrir es válido si el problema vuelve.
- [x] **QA-02 — Tickets › Editar datos** (propietario): el propietario (y el gestor con permiso `tickets`) puede editar los datos de cualquier ticket y registrar avances mientras el contrato esté activo; el inquilino, solo los tickets que reportó y mientras sigan abiertos. *Decidido: se mantiene.*