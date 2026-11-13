# Plan de la defensa

Recorrido de unos 8 minutos por el flujo principal: un inquilino encuentra una propiedad, el propietario le envía el contrato, el inquilino lo acepta y ambos gestionan el alquiler (pago, ticket y bitácora). Usa los datos que ya están en la base y se puede repetir: después de cada ensayo, `supabase/scripts/reset_defense_demo.sql` deja todo como al inicio.

## Preparación (una sola vez)

1. **Propiedad de la demo en el plan.** Con `propietario@prop.test`: Perfil › Ajustes › Mi plan › Propiedades del plan. Desmarcar "Apartamento centro" y marcar "Cuarto independiente". El plan Pro admite 3.
2. **Fotos.** Editar "Cuarto independiente" y subir 2 o 3 fotos, para que se vea bien en la búsqueda y en el detalle.
3. **Gestor (opcional, recomendado).** Con `propietario@prop.test`: Cuarto independiente › Gestores › invitar a `mantenimiento@prop.test` como Mantenimiento y marcarlo como predeterminado. Aceptar la invitación con esa cuenta. Así el ticket de la demo se asigna solo al gestor.
4. **Frase de la búsqueda con IA.** Probar con `buscador@prop.test` una frase que devuelva "Cuarto independiente" (está en Ciudad Cortés, Osa). Por ejemplo: «cuarto para una persona en Osa, máximo 100 mil». Si no aparece, ajustar la frase y anotarla aquí.
5. **Ensayo completo** y, al terminar, ejecutar `reset_defense_demo.sql` en el SQL Editor.

## Antes de empezar (el día de la defensa)

- Abrir `https://prop-api-mmu3.onrender.com/health` unos minutos antes: la API gratuita se duerme y tarda cerca de un minuto en despertar.
- Ejecutar `reset_defense_demo.sql` si hubo un ensayo después del último.
- **Dos teléfonos** (o teléfono y emulador), con la app abierta y la sesión iniciada:
  - **A:** `buscador@prop.test` (inquilino sin contrato).
  - **B:** `propietario@prop.test`.
- Con un solo teléfono, cada cambio de cuenta suma unos 30 segundos; en ese caso, saltar el paso 7.
- Contraseña de las cuentas: `Prueba123!`. Datos móviles o Wi-Fi estable.

## Recorrido

| # | Teléfono | Qué se hace | Qué se muestra | Tiempo |
|---|---|---|---|---|
| 1 | A | Bienvenida › Inicio. Buscar con la frase de la IA. | Búsqueda en lenguaje natural (IA): el texto se convierte en filtros. | 1:00 |
| 2 | A | Cambiar a Mapa. Abrir "Cuarto independiente": galería, descripción, ubicación. Guardarla. "Contactar propietario". | Mapa, detalle, guardados y contacto por WhatsApp o correo (sin abrirlos). | 1:00 |
| 3 | B | Inicio del propietario (indicadores). Propiedades › Cuarto independiente › Nueva solicitud de contrato: buscar `buscador@prop.test`, términos y enviar. | Panel, plan y creación del contrato a partir de una solicitud. | 1:30 |
| 4 | A | Notificación o Inicio › solicitud recibida › Aceptar. Aparece la pestaña Contrato. | El contrato se crea al aceptar; la app cambia según el estado del inquilino. | 0:45 |
| 5 | A | Contrato › Pagos › avisar el pago del mes (método y referencia). Contrato › Tickets › nuevo ticket con foto de la cámara (por ejemplo, «Fuga en el lavamanos»). | Calendario de pagos generado solo, aviso de pago y tickets con evidencia. | 1:30 |
| 6 | B | Notificaciones (pago avisado y ticket nuevo). Pagos › Confirmar. Ticket › Registrar avance: En progreso, fecha de visita y mensaje. | Notificaciones, confirmación de pagos y seguimiento de tickets. | 1:30 |
| 7 | A | Inicio con contrato: próximo pago y tickets. Contrato › Bitácora. | Indicadores del inquilino y bitácora con todo lo ocurrido, con su autor. | 0:45 |

**Cierre (30 s, solo hablado):** gestores con permisos por propiedad (mantenimiento y coadministrador), planes de suscripción y checkout, reseñas mutuas al finalizar el contrato, español e inglés. Si preguntan por algo de esto, el historial de `inquilino@prop.test` tiene contratos finalizados con reseñas.

## Si algo falla

- **La búsqueda con IA no responde:** usar los filtros de Zona y Precio; la búsqueda funciona sin la IA.
- **La API tarda:** es el arranque de Render; esperar o seguir con lo que no la usa (contrato, pagos y tickets van directo a Supabase).
- **No llega la notificación:** cambiar de pestaña o volver a la app; el contador se actualiza al volver.
