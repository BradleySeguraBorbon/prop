# Prop: API

API de Express + TypeScript. Qué va por aquí, la autenticación y el contrato de errores: ver la sección "API" del [README raíz](../README.md).

## Desarrollo

Node 24 o superior. Todos los comandos se ejecutan dentro de `api/`.

```bash
npm install
cp .env.example .env   # mismos valores de Supabase que app/.env
npm run dev            # recarga al guardar; http://localhost:3000/health
npm run typecheck
npm run build          # compila a dist/; npm start la ejecuta
```

## Probar desde el teléfono

La API escucha en `0.0.0.0`, así que el teléfono (o el emulador) la alcanza por la IP de la PC en la red local:

1. Buscar la IP de la PC (`ipconfig` en Windows, "Dirección IPv4").
2. En `app/.env`, poner `EXPO_PUBLIC_API_URL=http://<esa-ip>:3000` y reiniciar `npx expo start`. En el emulador de Android también sirve `http://10.0.2.2:3000`.
3. El teléfono debe estar en la misma red. Si no conecta, revisar que el firewall de Windows permita Node en redes privadas.

## Pagos

- `POST /checkout` (con usuario): crea la transacción pendiente con `create_checkout` y pide el cobro a la pasarela.
- `POST /webhooks/payments` (sin usuario): la pasarela avisa el resultado; usa `SUPABASE_SECRET_KEY` y verifica el encabezado `x-webhook-secret` contra `PAYMENT_WEBHOOK_SECRET`. Es una verificación provisional: al elegir la pasarela se cambia por su firma.
- **Pasarela demo** (`PAYMENT_GATEWAY=demo`, la de la v1): aprueba el pago al instante con `complete_checkout` (necesita `SUPABASE_SECRET_KEY`), sin cobrar, y devuelve `paymentUrl: 'prop://plans'`. La app reconoce su propio enlace y vuelve a Planes sin abrir el navegador. Solo para demostración: con ella cualquier propietario activa un plan gratis.
- Sin `PAYMENT_GATEWAY`, el checkout responde `PAYMENT_GATEWAY_UNAVAILABLE` (503). Para conectar una pasarela real: implementar `PaymentGateway` en `lib/payments/` y devolverla desde `getGateway()`; ni la ruta ni la app cambian.

## Búsqueda con IA y geocodificación

Todas con usuario. La API solo interpreta y geocodifica; la búsqueda de propiedades la sigue haciendo la app contra Supabase con `search_properties`.

- `POST /search/ai` `{ text }`: Gemini convierte el texto libre en tipo, precio, capacidad y lugar. Si el lugar es una provincia, cantón o distrito del catálogo, responde `filters.zone` (provincia → distrito); si no, lo geocodifica y responde `filters.bounds`, un cuadro de 2 km alrededor. `placeFound: false` si el lugar no apareció. Límite de 10 por minuto por usuario.
- `GET /geocode/search?q=` (lugar → coordenadas) y `GET /geocode/reverse?lat=&lng=` (coordenadas → dirección, que el formulario de publicar usa como sugerencia al marcar el pin). Nominatim, limitado a Costa Rica, con 1 consulta por segundo, caché en memoria y `User-Agent` propio, como pide su política de uso.
- Errores nuevos: `AI_UNAVAILABLE`, `AI_QUOTA_EXCEEDED`, `AI_INVALID_RESPONSE`, `GEOCODING_UNAVAILABLE` y `RATE_LIMITED`.
- El proveedor está detrás de `AiProvider` (`lib/ai/`). Gemini reintenta cuando responde 503 (saturado) y el último intento usa `AI_FALLBACK_MODEL`. Variables en `.env.example`.
- Si la API responde `AI_UNAVAILABLE`, la causa queda en la consola de la API (modelo inexistente, clave inválida, red).

## Despliegue (Render)

Web Service del plan gratuito, conectado al repo de GitHub. Se vuelve a desplegar solo con cada push a la rama configurada.

- **Root Directory** `api`, **Build** `npm ci && npm run build`, **Start** `npm start`, **Health Check Path** `/health`.
- **Variables:** las de [.env.example](.env.example) con sus valores, más `PAYMENT_GATEWAY=demo` y `NODE_VERSION=24`. `PORT` lo pone Render. `npm start` usa `--env-file-if-exists`, porque en Render no hay `.env`.
- **URL:** `https://prop-api-mmu3.onrender.com`. La app la recibe en `EXPO_PUBLIC_API_URL` (en `app/eas.json` para los builds de EAS).
- **Plan gratuito:** se duerme tras 15 minutos sin uso; el primer request tarda cerca de un minuto. Antes de una demostración, abrir `/health` para despertarla.
- Si el repo no aparece al crear el servicio: GitHub > Settings > Applications > Render > Configure, y darle acceso.

## Estructura

```
src/
  index.ts             arranque
  app.ts               middlewares y rutas
  env.ts               variables de entorno validadas con zod; sin ellas no arranca
  lib/supabase.ts      supabaseAuth (verifica tokens), supabaseForRequest(jwt) y supabaseAdmin() (webhook y pasarela demo)
  lib/payments/        PaymentGateway (interfaz), getGateway() y la pasarela demo
  lib/ai/              AiProvider (interfaz), su implementación con Gemini y el esquema de lo que se extrae del texto
  lib/geocoding.ts     Nominatim: lugar → coordenadas, coordenadas → dirección y el cuadro alrededor de un punto
  middleware/
    rate-limit.ts      límite por usuario en memoria (cuida la cuota gratuita de la IA)
    auth.ts            requireAuth: deja userId y supabase en res.locals
    validate.ts        validate('body' | 'query' | 'params', schema)
    errors.ts          ApiError(code, status, detail), fromDbError y el manejador de errores
  routes/              un router por dominio
```

## Agregar un endpoint

```ts
// routes/example.ts
export const exampleRouter = Router();

exampleRouter.get('/', requireAuth, validate('query', z.object({ q: z.string().min(1) })), async (_req, res) => {
  const { supabase } = res.locals as AuthLocals;
  const { q } = res.locals.query as { q: string };
  // ... consulta con RLS del usuario; ante un error: throw new ApiError('SOME_CODE', 400, { ... })
  res.json({ ... });
});
```

- Registrar el router en `app.ts`.
- Express 5 pasa al manejador de errores lo que se lance en un handler `async`, así que no hace falta `try/catch` ni `next(error)`.
- Todo código de error nuevo necesita su traducción en `app/src/lib/i18n/common.{es,en}.json`, bajo `errors`.
- Para probar con un usuario:
  - `curl -H "Authorization: Bearer <access_token>" http://localhost:3000/health/me`;
  - el token sale del login de una cuenta de prueba (ver el README raíz).
