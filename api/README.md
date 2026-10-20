# Prop — API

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

## Pagos (etapa 26)

- `POST /checkout` (con usuario): crea la transacción pendiente con `create_checkout` y pide el cobro a la pasarela.
- `POST /webhooks/payments` (sin usuario): la pasarela avisa el resultado; usa `SUPABASE_SECRET_KEY` y verifica el encabezado `x-webhook-secret` contra `PAYMENT_WEBHOOK_SECRET`. Es una verificación provisional: al elegir la pasarela se cambia por su firma.
- Mientras no haya pasarela, ambas responden `PAYMENT_GATEWAY_UNAVAILABLE` (503). Para conectar una: implementar `PaymentGateway` en `lib/payments/` y devolverla desde `getGateway()`.

## Estructura

```
src/
  index.ts             arranque
  app.ts               middlewares y rutas
  env.ts               variables de entorno validadas con zod; sin ellas no arranca
  lib/supabase.ts      supabaseAuth (verifica tokens), supabaseForRequest(jwt) y supabaseAdmin() (solo el webhook)
  lib/payments/        PaymentGateway: la interfaz que implementará la pasarela elegida
  middleware/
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
