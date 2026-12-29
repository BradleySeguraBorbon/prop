# Deployment

The API runs on Render and the app is built with EAS.

## API on Render

It is a Web Service on the free plan, connected to the GitHub repository. It redeploys on every push to the configured branch.

- **Root Directory** `api`, **Build** `npm ci && npm run build`, **Start** `npm start`, **Health Check Path** `/health`.
- **Variables:** the ones in [api/.env.example](../api/.env.example) with their values, plus `PAYMENT_GATEWAY=demo` and `NODE_VERSION=24`. Render sets `PORT`. `npm start` uses `--env-file-if-exists`, because there is no `.env` on Render.
- **URL:** `https://<service-name>.onrender.com`. The app receives it in `EXPO_PUBLIC_API_URL` (in `app/eas.json` for EAS builds).
- **Free plan:** it sleeps after 15 minutes without use, and the first request then takes about a minute. Before a demonstration, open `/health` to wake it up.
- If the repository doesn't appear when creating the service, give Render access in GitHub > Settings > Applications > Render > Configure.

## App with EAS

[app/eas.json](../app/eas.json) defines three profiles: `development` (development build, APK), `preview` (APK to install and test) and `production` (AAB for Google Play). The `EXPO_PUBLIC_*` variables go in `eas.json`, because `.env` is ignored by git and isn't uploaded to EAS. They are public values (the Supabase publishable key, the Google web client ID and the API URL); the secret key never goes there.

Run these commands inside `app/`:

```bash
npx eas-cli@latest login                          # Expo account
npx eas-cli build:configure                       # first time only: adds the projectId to app.json
npx eas-cli build -p android --profile preview    # builds the APK; the link or QR code appears at the end
```

- `EXPO_PUBLIC_API_URL` in `eas.json` points to the API on Render. If the service changes its URL, update it in all three profiles.
- **Google Sign-In in the APK:** the EAS keystore has its own SHA-1 (`npx eas-cli credentials -p android`). Google Cloud needs another **Android** OAuth client with `com.propik.app` and that SHA-1.
- After changing the name, package, icons or splash screen, the local `android/` folder keeps the previous values: run `npx expo prebuild --clean` and rebuild. EAS generates its own on every build.

## Logo and icons

The logo lives in [app/assets/brand/](../app/assets/brand): `logo.svg` (white symbol) and `logo-mono.svg` (silhouette for Android's monochrome icon). Everything else is generated, from `app/`:

```bash
npm run icons   # icon, Android adaptive icon (background, foreground and monochrome), splash (logo on a white circle) and favicon, in assets/images/
```

The background colors come from the theme's brand colors (`src/theme/tokens.ts`). To **change the logo**, replace both SVG files, update the paths in the `Logo` component (`components/ui/Logo.tsx`, used by the welcome and home screens), run `npm run icons` and rebuild, because the icons and splash screen are native.
