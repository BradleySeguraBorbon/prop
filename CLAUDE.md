# Prop

Contexto del proyecto, modelo de acceso, bitácora, tickets y flujo de migraciones: ver [README.md](README.md). Leerlo antes de tocar el esquema.

Pantallas, rutas, mockups y permisos por rol del cliente: ver [app/README.md](app/README.md). Leerlo antes de crear o modificar pantallas.

Plan de trabajo del cliente y en qué etapa va: ver [docs/roadmap-app.md](docs/roadmap-app.md). Al terminar una etapa, marcarla ahí.

## Permisos

- **Nunca** ejecutar `npx supabase db push`, commits, pushes ni otra acción sobre la base compartida o el repo remoto sin permiso explícito. Crear archivos de migración con `npx supabase migration new` sí está permitido.
- **Nunca** ejecutar acciones de git que cambien el estado del repo sin permiso explícito, ni siquiera locales: crear, cambiar o borrar ramas, commits, merges, rebases, stash, reset, checkout de archivos, tags, etc. Solo se permiten consultas (`status`, `diff`, `log`, `show`, `branch` sin argumentos). Si una tarea parece requerir una rama nueva, preguntar primero desde qué rama crearla (normalmente `develop`, que puede tener PRs ya fusionados).
- Si un punto del diseño de la app no está claro, preguntar antes de implementar.

## Convenciones

- Nombres de archivos (incluidas migraciones), políticas RLS, comentarios SQL y commits: **en inglés**. Los comentarios en español de migraciones ya aplicadas se quedan como están.
- Textos visibles al usuario: **siempre por i18n** (`es` por defecto y `en`), nunca fijos en el código. Ver la sección "Idiomas" de [app/README.md](app/README.md).
- Commits con el formato del README: `type (where): title` y viñetas.
- Pull requests: título en inglés con el mismo formato de commit (con squash merge se vuelve el commit en `main`); descripción en inglés o en español.

## Skills

Están en `.claude/skills/<nombre>/`, con sus referencias y scripts dentro de la misma carpeta. Se activan solos según la tarea o con `/<nombre>`, salvo los marcados como manuales.

| Skill | Cuándo se usa |
|---|---|
| `db-migration` | **Manual:** solo lo inicia el usuario con `/db-migration`. Crear, cambiar o revisar una migración o cualquier parte del esquema. Si una tarea lo necesita, pedirle que lo ejecute antes de escribir SQL |
| `work-issue` | Trabajar en un issue de principio a fin: plan aprobado, código, verificación, revisión y pull request, usando los demás skills. También sugiere el siguiente |
| `track-issues` | Crear y actualizar issues y tarjetas de GitHub, o consultar el avance. Es el único que escribe en ellos |
| `verify-changes` | Comprobar que los cambios funcionan (tipos, lint, tests, traducciones y API local) y reunir evidencia de cada criterio. No corrige código |
| `submit-changes` | Crear la rama, los commits, el push y el pull request, pidiendo aprobación antes de cada paso. Nunca fusiona |
| `skill-builder` | Crear, mejorar o auditar un skill. Usarlo siempre para eso |

## Diseño de pantallas

- Toda pantalla o modal con mockup se construye desde él (`docs/mockups/HTML`), sin reutilizar a ciegas componentes de otras pantallas. Seguir los niveles de encabezado y los patrones del README al final de `docs/mockups/prop-design-tokens.ts`.
- Una pantalla sin mockup se valora con el usuario antes de implementarla, siguiendo el estilo del nivel que le corresponde.
- Colores, sombras y tamaños salen del tema (`useTheme()` / `useStyles()`), nunca fijos ni importados de `tokens.ts`.
- Advertir antes de implementar patrones problemáticos en móvil, como un scroll dentro de otro scroll en la misma dirección, y proponer alternativas.

## Base de datos

- El esquema solo cambia por migración, nunca desde el dashboard. No editar migraciones ya aplicadas: crear una nueva.
- El acceso por permiso se evalúa con `has_property_permission` (y sus derivadas), nunca comparando `owner_id = auth.uid()` directamente.
- La lógica que cruza tablas en políticas va en funciones `security definer set search_path = public`, para evitar recursión de RLS.
- En políticas y funciones nuevas, usar `(select auth.uid())`.
- RLS no limita columnas: si un rol solo debe editar algunos campos, usar grants por columna (`revoke` de la tabla + `grant` de columnas) y, si hace falta distinguir entre usuarios del mismo rol, un trigger de guardia o una función RPC.
- Acceso de pago: la verificación de plan (`is_property_active`) va separada de `has_property_permission`, solo en escrituras (políticas `restrictive` de insert/update) y nunca en lecturas. Toda tabla nueva de la parte de pago la necesita, igual que toda función `security definer` que escriba en ella.
- La base nunca guarda ni lanza frases para el usuario. La bitácora usa `event_code` + `event_data`. Los errores se lanzan con un código en MAYÚSCULAS y sus datos en `detail` (JSON). Todo código nuevo necesita su traducción en la app.
- Un trigger o función que lea tablas de otros usuarios debe ser `security definer`; si no, RLS lo bloquea.
- Funciones nuevas: `revoke execute … from public, anon` y `grant … to authenticated` (y `anon` solo si sirve al catálogo público).
