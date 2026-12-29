# Propik: API

Express + TypeScript API for what needs secrets or external services: AI search, geocoding and plan checkout. Everything else goes straight from the app to Supabase.

It verifies the user's Supabase session and queries the database with that same token, so the database's access rules also apply here.

## Commands

Node.js 24 or later, inside `api/`:

```bash
npm install
cp .env.example .env   # fill in the Supabase values and delete the variables left empty
npm run dev            # http://localhost:3000/health
npm run typecheck
npm run build
```

## Endpoints

| Endpoint | Purpose |
|---|---|
| `GET /health` | Check that the API is running |
| `POST /search/ai` | Turn free text into search filters |
| `GET /geocode/search`, `GET /geocode/reverse` | Place to coordinates, and coordinates to address |
| `POST /checkout` | Start the purchase of a plan |
| `POST /webhooks/payments` | Receive the result of a payment |

## Documentation

- [API guide](../docs/api.md): structure, authentication, errors, payments, AI search and how to add an endpoint
- [Setup](../docs/setup.md#api): local development and access from a phone
- [Deployment](../docs/deployment.md#api-on-render): Render and its variables
