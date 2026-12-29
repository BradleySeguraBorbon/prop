# API

The Express API (`api/`) **only does what needs secrets or external services**, such as geocoding, AI search or the payment gateway webhook. Everything else goes straight from the app to Supabase, protected by RLS. To run it, see [setup.md](setup.md#api).

## Principles

- **Authentication.** It uses Supabase only; the API has no login, users or tokens of its own:
  - the app sends its session's access token in `Authorization: Bearer`;
  - `requireAuth` verifies it with `getClaims()` against the project's public keys;
  - the same token creates the request's Supabase client, so RLS applies as it does from the app.
- **No `service_role`** in user routes, except to complete a charge with the demo gateway. Otherwise it is used only where there is no user: the payment webhook.
- **Errors.** They have the same contract as the database: `{ code, details }`, with an UPPERCASE code and the data as a JSON string. The app translates them with `translateError`, and every new code needs its translation in `common`.
  - Base codes: `UNAUTHORIZED`, `VALIDATION_FAILED`, `NOT_FOUND` and `INTERNAL`.
- **Input.** It is validated with zod through `validate(source, schema)`.

## Structure

```
src/
  index.ts             startup
  app.ts               middleware and routes
  env.ts               environment variables validated with zod; it doesn't start without them
  lib/supabase.ts      supabaseAuth (verifies tokens), supabaseForRequest(jwt) and supabaseAdmin() (webhook and demo gateway)
  lib/payments/        PaymentGateway (interface), getGateway() and the demo gateway
  lib/ai/              AiProvider (interface), its Gemini implementation and the schema of what is extracted from the text
  lib/geocoding.ts     Nominatim: place to coordinates, coordinates to address, and the box around a point
  middleware/
    rate-limit.ts      in-memory limit per user (protects the free AI quota)
    auth.ts            requireAuth: leaves userId and supabase in res.locals
    validate.ts        validate('body' | 'query' | 'params', schema)
    errors.ts          ApiError(code, status, detail), fromDbError and the error handler
  routes/              one router per domain
```

## Payments

The full purchase flow is in [domain-rules.md](domain-rules.md#buying-a-plan).

- `POST /checkout` (signed in): creates the pending transaction with `create_checkout` and requests the charge from the gateway.
- `POST /webhooks/payments` (no user): the gateway reports the result. It uses `SUPABASE_SECRET_KEY` and checks the `x-webhook-secret` header against `PAYMENT_WEBHOOK_SECRET`. This check is provisional: a real gateway replaces it with its signature.
- **Demo gateway** (`PAYMENT_GATEWAY=demo`): approves the payment instantly with `complete_checkout` (needs `SUPABASE_SECRET_KEY`), without charging, and returns `paymentUrl: 'prop://plans'`. The app recognizes its own link and returns to Plans without opening the browser. It is only for demonstrations: with it, any owner can activate a plan for free.
- Without `PAYMENT_GATEWAY`, checkout responds `PAYMENT_GATEWAY_UNAVAILABLE` (503). To connect a real gateway, implement `PaymentGateway` in `lib/payments/` and return it from `getGateway()`; neither the route nor the app changes.

## AI search and geocoding

All of these need a signed-in user. The API only interprets and geocodes; the app still searches for properties in Supabase with `search_properties`.

- `POST /search/ai` `{ text }`: Gemini turns free text into type, price, capacity and place. If the place is a province, canton or district in the catalog, it responds with `filters.zone` (province to district). Otherwise it geocodes the place and responds with `filters.bounds`, a box of 2 km around it. `placeFound: false` means the place wasn't found. Limit: 10 per minute per user.
- `GET /geocode/search?q=` (place to coordinates) and `GET /geocode/reverse?lat=&lng=` (coordinates to address, which the publishing form suggests when the pin is placed). They use Nominatim, limited to Costa Rica, with 1 request per second, an in-memory cache and its own `User-Agent`, as its usage policy requires. Limit: 30 per minute per user on each one.
- Error codes: `AI_UNAVAILABLE`, `AI_QUOTA_EXCEEDED`, `AI_INVALID_RESPONSE`, `GEOCODING_UNAVAILABLE` and `RATE_LIMITED`.
- The provider sits behind `AiProvider` (`lib/ai/`). Gemini retries when it responds 503 (overloaded), and the last attempt uses `AI_FALLBACK_MODEL`. The variables are in [api/.env.example](../api/.env.example).
- If the API responds `AI_UNAVAILABLE`, the cause is in the API console (model not found, invalid key or network).

## Add an endpoint

```ts
// routes/example.ts
export const exampleRouter = Router();

exampleRouter.get('/', requireAuth, validate('query', z.object({ q: z.string().min(1) })), async (_req, res) => {
  const { supabase } = res.locals as AuthLocals;
  const { q } = res.locals.query as { q: string };
  // ... query with the user's RLS; on error: throw new ApiError('SOME_CODE', 400, { ... })
  res.json({ ... });
});
```

- Register the router in `app.ts`.
- Express 5 passes anything thrown in an `async` handler to the error handler, so `try/catch` and `next(error)` aren't needed.
- Every new error code needs its translation in `app/src/lib/i18n/common.{es,en}.json`, under `errors`.
- To test as a user, run `curl -H "Authorization: Bearer <access_token>" http://localhost:3000/health/me`. The token comes from signing in with a [test account](test-data.md#test-accounts).
