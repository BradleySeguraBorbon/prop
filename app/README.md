# Propik: mobile app

React Native client built with Expo and Expo Router, for owners, tenants and property managers. Each role has its own navigation and home screen, in Spanish and English.

## Commands

Inside `app/`:

```bash
npm install
cp .env.example .env        # fill in the values
npx expo run:android        # first time: builds and installs the development build
npx expo start              # daily work
npx tsc --noEmit            # typecheck
npx expo lint
```

The app doesn't run in Expo Go, because the map uses native code. Building it locally needs Android Studio and JDK 17.

## Structure

```
src/
  app/              Routes, one per screen
  features/         Components, hooks and data access for each domain
  components/ui/    Shared visual components
  lib/              Supabase client, API client, i18n and utilities
  theme/            Design tokens
  types/            Types generated from the database schema
```

## Documentation

- [Architecture](../docs/app/architecture.md): structure, theme, components, languages and navigation by role
- [Screens](../docs/app/screens.md): routes, mockups and who can do what
- [Setup](../docs/setup.md#app): development builds and database types
- [Deployment](../docs/deployment.md#app-with-eas): EAS builds, logo and icons
