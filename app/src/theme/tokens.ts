/**
 * PROP — Design Tokens
 * ---------------------------------------------------------------------------
 * Extraído directamente de los mockups aprobados: Home ×3, Panel de
 * propiedades, Búsqueda, Guardados, Detalle de propiedad, Gestión de
 * Contrato (propietario/inquilino) + sus 2 modales, Pagos, Tickets +
 * modal de ticket, Bitácora, Reseñas, e Historial de contratos.
 * Formato: objeto TS plano, listo para usarse con StyleSheet de React Native
 * o para mapear a un theme de una librería de UI.
 *
 * Notas de auditoría (inconsistencias detectadas y resueltas a un único
 * valor canónico — ver README al final del archivo):
 *  - success.text: se usó #27500A y #3B6D11 → se fijó #3B6D11
 *  - danger: #E24B4A (semántico) vs #F0997B (acento cálido, no semántico)
 *  - placeholder alterno #9FE1CB: válido solo para miniaturas de fotos
 *
 * Copia de trabajo de docs/mockups/prop-design-tokens.ts: a partir de aquí,
 * esta es la fuente de verdad del tema en la app.
 * Ajustes para React Native: radii.circle es numérico (RN no acepta '50%'),
 * y los tamaños de typography.size son los del mockup de 300px; los escalados
 * para el dispositivo real están en theme/index.ts.
 * ---------------------------------------------------------------------------
 */

export const colors = {
  // Escala de marca (cian monocromático)
  brand: {
    50: '#E6FBFC',
    100: '#C0F3F6',
    200: '#86E4EA',
    300: '#46CCD6',
    400: '#1FB0BE',
    500: '#0D8E9C', // base
    600: '#0A6F7A',
    700: '#08565F',
    900: '#052A2F',
  },

  // Texto
  text: {
    primary: '#0F2226',   // cuerpo, títulos de tarjeta (Inter)
    heading: '#052A2F',   // títulos grandes de pantalla (Plus Jakarta Sans) = brand.900
    secondary: '#5F5E5A', // subtítulos, metadatos
    muted: '#888780',     // íconos inactivos de navbar
    mutedIcon: '#B4B2A9', // íconos muy tenues (placeholder, flechas secundarias)
    onBrand: '#FFFFFF',   // texto sobre fondo sólido de marca
    link: '#0A6F7A',      // "Ver todos", enlaces secundarios = brand.600
    onTint: '#08565F',    // texto sobre fondos claros de marca (chips) = brand.700
  },

  // Superficies
  surface: {
    app: '#F5FDFE',        // fondo general de pantalla
    card: '#FFFFFF',       // tarjetas y componentes
    neutralChip: '#F1EFE8',// chip/tab inactivo, fondos neutros cálidos
    lockedIcon: '#E7E5DC', // fondo del ícono en una función bloqueada (lockedFeatureCard)
  },

  border: {
    default: '#D8EEEF',
    accent: '#B9E6EA',     // bordes discontinuos (ej. propiedad disponible)
  },

  // Semántica de estado
  semantic: {
    success: { bg: '#EAF3DE', text: '#3B6D11', dot: '#4E9A3C', soft: '#8FBF7E' },
    warning: { bg: '#FAEEDA', text: '#854F0B', dot: '#E0932E', soft: '#E0AD6E' },
    info:    { bg: '#E6FBFC', text: '#08565F', dot: '#0D8E9C', soft: '#6FC2CC' },
    danger:  { solid: '#E24B4A' },
    rating:  '#EF9F27', // estrellas de reseña
  },

  // Prioridad de tickets — independiente de la semántica de estado (arriba),
  // nunca combinar ambas escalas en un mismo badge
  priority: {
    high:   { bg: '#FDE7E6', text: '#B3312F' },
    medium: { bg: '#FBF0D9', text: '#8A6A1E' },
    low:    { bg: '#F1EFE8', text: '#5F5E5A' }, // = surface.neutralChip + text.secondary
  },

  // Acentos no semánticos (usar con criterio, no como estado)
  accent: {
    warmCoral: '#F0997B', // línea de actividad/bitácora, decorativo
  },

  // Placeholders de imagen (miniaturas sin foto real todavía)
  imagePlaceholder: {
    cyan100: '#C0F3F6',
    cyan200: '#86E4EA',
    altMint: '#9FE1CB', // tono alterno — solo para variar miniaturas, no usar en UI funcional
  },

  // Hoja inferior (modales de formulario): asa y fondo que oscurece la pantalla
  sheet: {
    handle: '#D3D1C7',
    backdrop: 'rgba(5, 42, 47, 0.35)',
  },

  // Botones pequeños sobre una foto (ej. quitar una miniatura)
  overlayOnPhoto: 'rgba(15, 34, 38, 0.5)',

  // Overlays sobre fondo sólido de marca (stats en hero cards)
  overlayOnBrand: {
    subtle: 'rgba(255,255,255,0.15)',
    medium: 'rgba(255,255,255,0.18)',
    strong: 'rgba(255,255,255,0.20)',
  },
} as const;

export const typography = {
  fontFamily: {
    heading: 'Plus Jakarta Sans', // 600–700
    body: 'Inter',                // 400–500–600
  },
  weight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
  },
  // Tamaños tal como se usaron en los mockups (base 300px de ancho de pantalla;
  // escalar proporcionalmente al implementar en tamaño real de dispositivo)
  size: {
    h1: 17,        // título principal de pantalla (Home, Guardados, Panel)
    h2: 15,        // título de tarjeta hero secundaria
    sectionTitle: 12, // "Recomendados para ti", "Descripción", etc.
    bodyLarge: 13,
    body: 11,
    bodySmall: 10,
    caption: 9,
    micro: 8,       // texto dentro de badges/chips pequeños
  },
} as const;

export const radii = {
  screen: 20,   // contenedor externo de pantalla / bottom sheets grandes
  container: 16,// contenedor de contenido de pantalla
  card: 14,     // tarjetas de listado, hero cards, tabs flotantes
  control: 12,  // inputs, botones, íconos de acceso rápido (44px), corner-accent
  thumbnail: 10,// miniaturas de fotos (52–64px), íconos de acceso rápido (34px)
  chip: 8,      // botones tipo chip pequeños (Contrato, Tickets, Destacar)
  pill: 9999,   // badges, tabs, filtros — totalmente redondeado
  circle: 9999, // avatares, FAB circular, botones flotantes de foto
} as const;

export const spacing = {
  screenX: 16,    // margen horizontal de pantalla
  sectionY: 14,   // separación vertical entre secciones
  cardPadding: 10,// padding interno de tarjetas de listado
  gapXs: 4,
  gapSm: 6,
  gapMd: 8,
  gapLg: 10,
} as const;

export const shadows = {
  card: '0 1px 3px rgba(8, 86, 95, 0.06)',
  chip: '0 1px 2px rgba(8, 86, 95, 0.10)',
  floatingBar: '0 4px 14px rgba(8, 86, 95, 0.14)', // tabs flotantes sobre header
  photoButton: '0 2px 6px rgba(8, 86, 95, 0.18)',  // back/save sobre foto
  fab: '0 6px 16px rgba(13, 142, 156, 0.40)',
  sheet: '0 -6px 20px rgba(5, 42, 47, 0.25)',      // hojas inferiores (sheetModal.overlayShadow)
} as const;

/**
 * Patrón de "ángulo de esquina" (corner accent) — detalle de identidad usado
 * en las tarjetas del Panel de propiedades para indicar estado sin depender
 * solo de texto/badge.
 *  - Tamaño: 16×16
 *  - Posición: top 5 / left 5 (a medio camino entre el borde de la tarjeta
 *    -radii.card- y el de la miniatura -radii.thumbnail-)
 *  - Grosor de línea: 2px
 *  - Radio de la curva: 12 (punto intermedio entre 14 y 10)
 *  - Color: semantic.<estado>.soft (nunca el color .dot sólido)
 */
export const cornerAccent = {
  size: 16,
  offset: 5,
  strokeWidth: 2,
  radius: 12,
} as const;

/**
 * Nodo de línea de tiempo (Bitácora) — mismo código de color que el
 * calendario de Gestión de Contrato, pero en tono .soft y tamaño pequeño
 * para no competir visualmente con el contenido de cada entrada.
 */
export const timelineNode = {
  size: 8,
  color: 'semantic.<tipo>.soft', // success.soft | warning.soft | info.soft
} as const;

/**
 * Indicador informativo vs. control de filtro — ambos pueden convivir en el
 * mismo encabezado de lista, pero deben distinguirse para que el usuario no
 * intente "tocar" un dato puramente informativo.
 *  - Informativo (no interactivo): texto plano + punto de color, SIN fondo
 *    ni borde de pill. Ej. "6 pagados", "1 por confirmar".
 *  - Filtro (interactivo): pill con fondo — colors.brand[500] si está activo,
 *    surface.neutralChip si no — siguiendo radii.pill.
 */
export const infoIndicator = {
  dotSize: 6,
  gap: spacing.gapSm,
  // Nunca usar surface.neutralChip ni radii.pill en un indicador informativo:
  // esa combinación queda reservada para los filtros.
} as const;

/**
 * Tarjeta de función bloqueada (ej. "Reseñas" antes de finalizar el
 * contrato) — mismo grid que el resto de accesos de "Gestión", pero en tono
 * neutro apagado para comunicar indisponibilidad sin ocultar la opción.
 */
export const lockedFeatureCard = {
  background: '#F1EFE8',       // surface.neutralChip
  iconBackground: '#E7E5DC',
  iconColor: '#888780',        // text.muted
  labelColor: '#5F5E5A',       // text.secondary
  helperColor: '#888780',      // text.muted
} as const;

/**
 * Modal de formulario (bottom sheet) — usado en Editar detalles, Agregar
 * evento, y Crear/editar ticket.
 */
export const sheetModal = {
  topRadius: 20,                // = radii.screen, solo esquinas superiores
  handle: { width: 32, height: 3, color: '#D3D1C7', radius: 2 },
  overlayShadow: '0 -6px 20px rgba(5, 42, 47, 0.25)',
  closeButton: { size: 22, background: '#F1EFE8', iconColor: '#5F5E5A' },
} as const;

/**
 * Ítem de lista sin badge de estado (ej. Historial de contratos) — cuando
 * TODOS los ítems de una lista comparten el mismo estado implícito
 * (ej. todos "finalizados"), no se repite el badge; en su lugar se usa un
 * chevron para indicar que la fila es interactiva.
 */
export const plainListItem = {
  avatarOrThumbSize: 44,
  trailingIcon: 'chevron-right',
  trailingIconColor: '#B4B2A9', // text.mutedIcon
} as const;

export const theme = {
  colors,
  typography,
  radii,
  spacing,
  shadows,
  cornerAccent,
  timelineNode,
  infoIndicator,
  lockedFeatureCard,
  sheetModal,
  plainListItem,
};
export default theme;

/**
 * README rápido para el equipo
 * ---------------------------------------------------------------------------
 * - Jerarquía de header por nivel de pantalla:
 *     Nivel 1 (Home por rol)        → hero card sólida en colors.brand[500]
 *     Nivel 2 (paneles/listados)    → banda curva SOLO si hay métricas que
 *                                      resaltar (ej. Panel de propiedades);
 *                                      header plano si no las hay (Búsqueda,
 *                                      Guardados)
 *     Nivel 3 (detalle)             → chrome mínimo, foto + botones flotantes
 * - Los badges de estado SIEMPRE van en una sola línea (white-space: nowrap)
 *   y combinan semantic.<estado>.bg + .text + .dot (nunca solo color de fondo)
 * - Los accesos de acción dentro de una tarjeta (Contrato, Tickets, Destacar)
 *   usan surface.app + shadows.chip + radii.chip — nunca texto plano sin fondo
 * - No hay módulo de mensajería en la app: el navbar reserva ese espacio para
 *   la función más recurrente de cada rol (propietario → Cobros, inquilino
 *   con contrato → Contrato, buscador → Notificaciones)
 * - Nivel 2 tiene DOS composiciones válidas de banda curva, ambas con los
 *   mismos radii/shadows/color base:
 *     · Agregada (Panel de propiedades): 3 pastillas numéricas
 *     · Protagonista (Gestión de Contrato): avatar+nombre de la persona
 *       arriba, métricas accionables compactas debajo
 * - Permisos por rol dentro de Gestión de Contrato:
 *     · Editar detalles del contrato → SOLO propietario
 *     · Agregar evento a la bitácora → SOLO propietario (el inquilino usa
 *       Tickets para reportar cosas, no la bitácora)
 *     · Confirmar/rechazar un aviso de pago → SOLO propietario
 *     · Reportar/enviar aviso de pago, crear tickets → AMBOS roles
 * - Bitácora: línea de tiempo unificada de pagos + tickets + eventos de
 *   contrato, de solo lectura, orden cronológico ascendente (más reciente
 *   abajo, como un chat) — ver `timelineNode`
 * - Reseñas: revelación mutua — la reseña de la otra parte permanece oculta
 *   (lockedFeatureCard-like, con ícono de espera) hasta que ambas partes
 *   hayan enviado la suya
 * - Sin kanban/drag-and-drop en Tickets: se evaluó y se descartó por fricción
 *   de gesto en móvil y bajo volumen de tickets por contrato; el cambio de
 *   estado se hace desde el modal de edición del ticket
 * - Historial de contratos reutiliza el mismo componente de tarjeta para
 *   propietario e inquilino, solo intercambiando qué par de datos protagoniza
 *   (inquilino+fechas vs. propiedad+propietario+fechas) — ver `plainListItem`
 * - Íconos que deben leerse siempre (corazones, estrellas de rating) se
 *   implementan como SVG/vector embebido, no como fuente de íconos web, para
 *   evitar depender de que el navegador cargue una fuente externa
 * ---------------------------------------------------------------------------
 */