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

- Al abrir la pestaña de ajustes en el navbar, muestra unas opciones, pero luego de 1 o 2 segundos se actualiza y muestra todas, eso hace que un uusario que trabaje muy rapido seleccione por ejemplo cerrar sesión rapidamente y luego se myestren todas las opciones, daña la UX
- En la pantalla de gestión de contrato se sigue mostrando BP en el avatar en lugar de la imagen de perfil del propietario o inquilino según corresponda, revisar esto en todos los avatares, hay que mantener consistencia

## Requiere decisión

Opciones y recomendación de Claude. No se implementa hasta que el usuario decida.

_(ninguno)_

## Por corregir

### Bloqueante

Rompe un flujo de la defensa: login, pago, crash, datos que no cargan.

_(ninguno)_

### Importante

Funciona, pero mal: datos, navegación, teclado, safe area.

- [ ] **QA-13 — Detalle de propiedad › Galería** (todos): cuesta deslizar las fotos de lado; el gesto se confunde con el scroll vertical de la pantalla.
- [ ] **QA-17 — Proyecto › Análisis de seguridad**: revisión enfocada de la API (auth, validación, errores) y de las políticas RLS y funciones `security definer`; se corrige solo lo grave. *Decidido: revisión enfocada antes de la entrega.*
- [ ] **QA-19 — Encabezados › Títulos cortados** (todos): títulos como "Solicitud de contrato" o "Detalles de propiedad" se cortan ("Solicitu…"). El encabezado reserva 84 px a cada lado del título para centrarlo aunque no haya acción a la derecha. Plan: reservar solo lo que ocupan el botón de volver y la acción, y que el texto se reduzca un poco antes de cortarse.

**Resueltos**

- [x] **QA-03 — Tickets › Fotos** (todos): el campo de fotos de un ticket o avance solo abría la galería. Al tocar "+" ahora se elige "Tomar foto" o "Elegir de la galería"; si se negó el permiso, ofrece abrir los ajustes.
- [x] **QA-04 — Tickets › Registrar avance** (todos): el teclado tapaba el mensaje y el botón de la hoja. La hoja ahora baja hasta el mensaje y el botón al escribir. Causa del botón cortado: en Android, React Native reporta el alto del teclado sin la barra de navegación del sistema, que el teclado también cubre; `useKeyboardHeight` ahora la suma (afecta a todas las hojas y pantallas con campos).
- [x] **QA-05 — Perfil › Cerrar sesión** (todos): no siempre cerraba al primer toque, sin indicar que estaba cerrando. La fila muestra un indicador y queda bloqueada mientras cierra; si falla el cierre de Google, la sesión se cierra igual.
- [x] **QA-12 — Inicio › Recomendados para ti** (inquilino sin contrato): las tarjetas no respondían un momento después de deslizar: mientras el carrusel seguía en movimiento, el primer toque solo lo detenía. Ahora frena rápido y se detiene en cada tarjeta.
- [x] **QA-27 — Pagos › Tarjeta de un pago atrasado** (propietario): "Marcar pagado" se montaba sobre la etiqueta de estado. La tarjeta va en dos filas: el mes con la etiqueta a la derecha, y debajo el detalle con "Marcar pagado", bajo la etiqueta.

### Menor

Textos, espaciados, detalles visuales.

- [ ] **QA-06 — Notificaciones › Botón "Marcar leídas"** (todos): hoy es solo texto de enlace (como en el mockup `prop_notificaciones`) y no se ve como botón ni responde al toque. *Decidido: mejorar el estilo*: chip pequeño con ícono de check y efecto al presionar.
- [ ] **QA-11 — Bienvenida › Selector de idioma** (sin sesión): el idioma solo se cambiaba en Ajustes, con sesión. *Decidido:* botón pequeño arriba a la derecha de la bienvenida (por ejemplo "ES") que abre la misma hoja de idioma de Ajustes. No está en el mockup `prop_splash`.
- [ ] **QA-18 — Búsqueda › Limpiar filtros con IA** (buscador): después de una búsqueda con IA, que aplica varios filtros a la vez, solo se pueden limpiar uno por uno. "Limpiar filtros" hoy solo aparece cuando no hay resultados. Agregar un acceso visible para quitarlos todos.
- [ ] **QA-20 — Splash › Contraste del logo** (todos): en el splash nativo, el logo va en blanco sobre el fondo de marca y el techo inferior (50 % de opacidad) casi no se distingue. *Decidido:* el logo no cambia; el splash usa la misma solución de la bienvenida: el logo de color de marca sobre un círculo blanco. Se genera en `npm run icons` (`splash-icon.png`) y requiere `npx expo prebuild` y recompilar.
- [ ] **QA-21 — Detalle de propiedad › "Ver más"** (todos): aparece siempre, aunque la descripción quepa en las 4 líneas. Debe aparecer solo si el texto se corta (vista pública y de gestión).
- [ ] **QA-23 — Notificaciones › Título de tickets** (todos): el título dice "Novedad en #1". Debe nombrar el ticket por su título, por ejemplo "Novedad en «Fuga en el baño»", y el número pasa al texto. Solo cambian las traducciones: el título del ticket ya viene en los datos de la notificación.
- [ ] **QA-24 — Tickets › "Responder #1"** (todos): los títulos de las hojas dicen "Responder #1"; deben decir "Responder ticket #1", y lo mismo donde aparezca solo el número.
- [ ] **QA-26 — Barra de pestañas › "Notificaciones" cortado** (todos): la etiqueta de la pestaña se corta ("Notificacion…") en pantallas angostas. Plan: mantener el nombre (es el del mockup) y que las etiquetas se ajusten al ancho (texto que se reduce un poco antes de cortarse).

**Resueltos**

- [x] **QA-07 — Perfil › Ajustes, QA-14 — Perfil › "Editar perfil" repetido y QA-16 — Perfil › Acceso a Notificaciones** (todos): el menú de perfil queda con Ajustes y Cerrar sesión (Editar perfil sigue bajo el nombre; Notificaciones es una pestaña). Ajustes queda con Mi plan (solo propietario), Idioma y Cerrar sesión.
- [x] **QA-08 — Perfil y registro › Teléfono** (todos): el número se formatea mientras se escribe (`8888 8888`) en el registro, completar perfil y editar perfil; solo dígitos, máximo 8, y si se pega con `+506` lo quita.
- [x] **QA-10 — Mi contrato › Contraparte** (inquilino y propietario): el nombre de la banda no decía quién era. La banda completa muestra el rol sobre el nombre, y la compacta lo antepone a la propiedad ("Inquilino · Apartamento centro").
- [x] **QA-15 — Inicio › Avatar** (todos): salían las iniciales aunque hubiera foto de perfil; ahora muestra la foto.
- [x] **QA-22 — Inicio › Contador de notificaciones** (propietario y gestor): ahora es rojo, como en la barra de pestañas.
- [x] **QA-28 — Inicio › Avatar abre Perfil** (todos): al tocar la foto o las iniciales del inicio se abre la pestaña Perfil.
- [x] **QA-29 — Tickets › Detalle en una sola tarjeta** (todos): el reporte y su atención van en una tarjeta, con un separador ligero como en la lista; el responsable tiene más ancho que la fecha. Los avatares muy pequeños usan iniciales, no la foto.

## Descartado

No es bug o queda como trabajo futuro, con el motivo.

- [x] **QA-01 — Tickets › Avance en un ticket resuelto** (gestión): se puede registrar un avance en un ticket resuelto y, con "En progreso", el ticket se reabre. *Decidido: se mantiene*, porque reabrir es válido si el problema vuelve.
- [x] **QA-02 — Tickets › Editar datos** (propietario): el propietario (y el gestor con permiso `tickets`) puede editar los datos de cualquier ticket y registrar avances mientras el contrato esté activo; el inquilino, solo los tickets que reportó y mientras sigan abiertos. *Decidido: se mantiene.*
- [x] **QA-25 — Tickets › Editar el propio ticket** (inquilino): el inquilino solo edita el ticket que reportó mientras está *Abierto*; después solo responde. *Decidido: se mantiene* (no repudio); la evidencia que falte se adjunta en una respuesta, que acepta fotos.
- [x] **QA-09 — Mi contrato › Barra superior** (inquilino y propietario): al bajar y subir rápido aparecía una línea en la barra superior y la barra de estado se veía blanca. *Decidido: se descarta*: no se pudo precisar el caso ni reproducirlo.