# Prop

Aplicación móvil de búsqueda y gestión de alquileres residenciales de largo plazo, enfocada en zonas fuera del GAM (Pérez Zeledón / Zona Sur).

## Estructura

```
prop/
  app/        Cliente móvil (React Native + Expo)
  api/        API de lógica compleja (Express)
  supabase/   Migraciones del esquema de base de datos
```

## Stack

- **Cliente:** React Native + Expo
- **Base de datos:** PostgreSQL en Supabase
- **Auth y Storage:** Supabase
- **API:** Express (por desarrollar)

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

## Base de datos

Se trabaja sobre un único proyecto de Supabase compartido. El esquema se versiona con archivos de migración en `supabase/migrations/`, nunca editando la base directamente desde el dashboard.

### Crear un cambio de esquema

```bash
npx supabase migration new <nombre_descriptivo>
```

Genera un archivo SQL vacío con timestamp. Escribir el SQL ahí y aplicarlo:

```bash
npx supabase db push
```

Luego commitear el archivo. El otro colaborador solo necesita `git pull`, ya que la base compartida ya tiene el cambio.

`db push` lleva registro de las migraciones aplicadas, por lo que ejecutarlo dos veces no duplica nada.

### Consideraciones

- **RLS está habilitada en todas las tablas.** Una tabla sin políticas está completamente cerrada y no devuelve datos desde el cliente. Toda tabla nueva debe incluir `alter table ... enable row level security` en su migración.
- **Los enums se amplían, no se editan.** Agregar un valor es `alter type ... add value 'nuevo'`. Si en la misma migración se inserta un registro que usa ese valor nuevo, hay que separarlo en dos archivos: PostgreSQL no permite usar un valor de enum en la misma transacción donde se creó.
- **Los campos de estado usan enums, no `text`.** Mantener esa convención en tablas nuevas.

## Estado actual

- [x] Esquema completo de base de datos
- [x] Buckets de Storage con políticas de acceso
- [ ] Políticas RLS de las tablas
- [ ] Datos semilla (`plans`, `locations`)
- [ ] Cliente en Expo
- [ ] API en Express

## Storage

Dos buckets públicos en lectura, con escritura restringida por políticas:

- `property-photos/{property_id}/{archivo}`
- `profile-photos/{user_id}/{archivo}`

Respetar esa estructura de carpetas: las políticas de acceso validan permisos leyendo el primer segmento de la ruta.

## Convención de commits

```
type (where): title

- Punto descriptivo
- Otro punto descriptivo
```

En inglés.