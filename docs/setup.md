# Setup

How to install the project and run the app and the API locally. For publishing them, see [deployment.md](deployment.md).

## Requirements

- Node.js 24 or later, and npm
- A Supabase account with access to the project (ask for an invitation)
- To build the app locally: Android Studio with the Android SDK, and JDK 17

## Install

```bash
git clone <repository-url>
cd prop
npm install
npx supabase login
npx supabase link --project-ref <project-ref>
```

The `project-ref` identifies the project in Supabase. It appears in the Project URL (`https://<project-ref>.supabase.co`) and in Project Settings > General as "Reference ID".

The `link` command asks for the database password. Request it through a secure channel.

There is no need to run `db push` after cloning: the shared database already has every migration applied.

## Local Supabase

A local copy of the database, to try migrations and access rules without touching the shared one. It needs Docker running. Run from the repository root:

```bash
cp supabase/seed.local.example.sql supabase/seed.local.sql   # then replace CHANGE_ME with a password
npx supabase start          # first time downloads several GB
npx supabase db reset       # recreates the local database: every migration, then the test data
npx supabase status         # local URL and keys
npx supabase stop           # keeps the data
```

Its ports are open to the local network with default credentials, so keep only test data in it, and stop it on networks you don't trust.

`db reset` erases the local database. **Never add `--linked` or `--db-url`**: they point it at another database.

To use it, replace these values in your `.env` files with the ones `status` shows (API URL and publishable key), and keep a copy of the shared ones to switch back:

| File | Variable | Local value |
|---|---|---|
| `api/.env` | `SUPABASE_URL` | `http://127.0.0.1:54321` |
| `api/.env` | `SUPABASE_PUBLISHABLE_KEY` | the local publishable key |
| `app/.env` | `EXPO_PUBLIC_SUPABASE_URL` | `http://<computer-ip>:54321` (Android emulator: `http://10.0.2.2:54321`) |
| `app/.env` | `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the local publishable key |

`SUPABASE_SECRET_KEY` in `api/.env`, needed only for payments, also has a local value. Restart `npm run dev` and `npx expo start` after changing them. The app uses the API in `EXPO_PUBLIC_API_URL`: point it at your local API, because the deployed one only accepts sessions of the shared database. Google sign-in isn't set up locally, so sign in with a [test account](test-data.md#test-accounts). Studio, to browse the data, is at http://127.0.0.1:54323.

## API

Run these commands inside `api/`:

```bash
npm install
cp .env.example .env   # same Supabase values as app/.env
npm run dev            # reloads on save; http://localhost:3000/health
npm run typecheck
npm run build          # compiles to dist/; npm start runs it
```

Only `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are required. The rest can stay empty: without them, AI search or checkout answers that it is unavailable.

To run it in a container instead, use `docker compose up --build` from the repository root. It reads the values in `api/.env`.

### Reach the API from a phone

The API listens on `0.0.0.0`, so a phone or emulator reaches it through the computer's IP address on the local network:

1. Find the computer's IP address (`ipconfig` on Windows, "IPv4 Address").
2. In `app/.env`, set `EXPO_PUBLIC_API_URL=http://<that-ip>:3000` and restart `npx expo start`. The Android emulator can also use `http://10.0.2.2:3000`.
3. Connect the phone to the same network. If it can't connect, check that the Windows firewall allows Node on private networks.

## App

The app uses Expo SDK 57 with a **development build** (`expo-dev-client`), not Expo Go: the map (MapLibre) has native code that Expo Go doesn't include.

Run these commands inside `app/`:

```bash
npm install
cp .env.example .env        # fill in the Supabase URL and publishable key, and the API URL
npx expo run:android        # builds and installs the development build (USB phone or emulator)
npx expo start              # daily work: starts the JS server, with the app already installed
npx expo install <package>  # always instead of npm install, to match the SDK version
npx tsc --noEmit            # typecheck before calling anything finished
```

- **When to rebuild:** run `npx expo run:android` again only after adding a library with native code or changing `app.json`. JS and TS changes appear instantly with `npx expo start`.
- **The `android/` folder is generated** (`npx expo prebuild`) and ignored by git. Never edit it by hand: native settings go in `app.json` and its plugins.
- **Package:** `com.propik.app` (Android and iOS). It can change only until the app is published in a store. Changing it requires new Android OAuth clients in Google Cloud for the new package (one per SHA-1: debug and EAS) and regenerating `android/` with `npx expo prebuild --clean`.

[app/AGENTS.md](../app/AGENTS.md) has Expo's rules for AI agents: read the documentation for the exact SDK version and use `npx expo install`.

## Database types

The app's schema types are regenerated after each migration, from the repository root:

```bash
npx supabase gen types typescript --linked > app/src/types/database.ts
```

Run it from Bash (Git Bash on Windows), not PowerShell: PowerShell's `>` can save the file as UTF-16, which breaks the linter.
