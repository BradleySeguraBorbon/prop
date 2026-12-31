# Propik

A mobile app to find and manage long-term residential rentals in Costa Rica, focused on areas outside the Greater Metropolitan Area, such as Pérez Zeledón and the Zona Sur.

It covers the whole rental: a tenant finds a property, accepts the owner's contract request, and both follow payments, maintenance tickets and history in one place.

"Prop" is the project's code name, used in the repository, the code and the `prop://` links.

## Features

- **Search** by filters, on a map, or by describing what you need in your own words, which AI turns into filters
- **Contracts** created from a request that the tenant accepts, with a permanent logbook of what happened
- **Payments** scheduled by month, reported by the tenant and confirmed by the owner
- **Maintenance tickets** with photos, assignees and progress updates
- **Managers** with permissions per property, such as maintenance or co-administration
- **Reviews** between owner and tenant, revealed only when both are in or the deadline passes
- **Paid plans** for owners, based on how many properties they manage
- **Spanish and English** throughout the app

Version 1.0 runs on Android. Payments use a demo gateway that approves them without charging. Push notifications, iOS and a real payment gateway are future work.

## Architecture

```mermaid
flowchart LR
    app["Mobile app<br/>React Native + Expo"] -->|"data, protected by RLS"| supabase["Supabase<br/>PostgreSQL, Auth, Storage"]
    app -->|"AI search, geocoding, checkout"| api["API<br/>Express + TypeScript"]
    api -->|"with the user's token"| supabase
    api --> gemini["Gemini"]
    api --> nominatim["Nominatim"]
```

Most requests go straight from the app to Supabase, where row-level security decides what each person can see and change. The API handles only what needs secrets or external services.

| Part | Technology |
|---|---|
| Mobile app | React Native, Expo SDK 57, Expo Router, TypeScript |
| Database, auth and storage | Supabase (PostgreSQL with RLS) |
| API | Express 5, TypeScript, zod |
| Maps and geocoding | MapLibre with OpenFreeMap, Nominatim (OpenStreetMap) |
| AI | Gemini |
| Hosting and builds | Render, EAS |

## Repository

```
prop/
  app/        Mobile client
  api/        API
  supabase/   Schema migrations, test data and access rule tests
  docs/       Technical documentation and mockups
```

## Quick start

You need Node.js 24 or later and access to the Supabase project.

```bash
git clone <repository-url>
cd prop/api
npm install
cp .env.example .env    # fill in the Supabase values
npm run dev
```

The app needs a development build. [docs/setup.md](docs/setup.md) explains it, along with the full installation. To work against a database on your computer, pointing `api/.env` and `app/.env` to it, see [Local Supabase](docs/setup.md#local-supabase).

## Documentation

| Topic | Document |
|---|---|
| Installation and local development | [docs/setup.md](docs/setup.md) |
| Access model, migrations, RLS and storage | [docs/database.md](docs/database.md) |
| Tickets, notifications and paid plans | [docs/domain-rules.md](docs/domain-rules.md) |
| API | [docs/api.md](docs/api.md) |
| App architecture and conventions | [docs/app/architecture.md](docs/app/architecture.md) |
| Screens, routes and permissions | [docs/app/screens.md](docs/app/screens.md) |
| Seed data and tests | [docs/test-data.md](docs/test-data.md) |
| Deployment | [docs/deployment.md](docs/deployment.md) |
| How we work | [docs/development-workflow.md](docs/development-workflow.md) |

## Authors

- [Bradley Segura Borbón](https://github.com/BradleySeguraBorbon)
- [Sebastián Vega Zúñiga](https://github.com/SebaVZ)
