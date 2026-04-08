# Decide Mobile

Android-first mobile app scaffold for Decide, built with Expo Router, TanStack Query, and Zustand.

## Why this structure

- `app/` keeps routing and screen entry points explicit.
- `src/api/` mirrors the existing `decide-api` contract under `/api/v1`.
- `src/types/` holds shared mobile-safe copies of backend response and domain shapes.
- `src/store/` stays intentionally light so server state remains in React Query.

## Current backend reality

The current backend already supports mobile browsing and recommendation flows:

- `GET /api/v1/phones`
- `GET /api/v1/phones/featured`
- `GET /api/v1/phones/search`
- `GET /api/v1/phones/:slug`
- `POST /api/v1/agent/decide`
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `POST /api/v1/auth/forgot-password`
- `POST /api/v1/auth/reset-password`

The mobile app now uses the dedicated mobile auth contract, including:

- `POST /api/v1/mobile-auth/login`
- `POST /api/v1/mobile-auth/register`
- `POST /api/v1/mobile-auth/google`
- `POST /api/v1/mobile-auth/refresh`
- `POST /api/v1/mobile-auth/logout`
- `GET /api/v1/mobile-auth/me`

Google sign-in on mobile is Android-first and uses the secure backend `id_token` exchange. It requires:

- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`
- an Android development or release build
- correct Google Cloud OAuth client setup for your Android package/signing keys

Expo Go and the browser preview do not include the native Google auth flow.

Password recovery now includes native forgot-password and reset-password screens. For local Android QA, reset emails should open the backend handoff page at `http://127.0.0.1:3001/reset-password?token=...` through `adb reverse`, and that page then opens `decide://reset-password?...` inside the app.

Forgot-password copy now explicitly distinguishes Decide password accounts from Google sign-in accounts, and backend reset emails can use a dedicated `PASSWORD_RESET_URL_BASE` when the reset link should target a real app or web URL instead of a local frontend host.

Admin stays web-owned. Mobile can expose a browser handoff to the real web admin dashboard for admin users when `EXPO_PUBLIC_WEB_APP_URL` is configured for the build. On development builds, the admin handoff can also fall back to the local web app at `http://127.0.0.1:3000/admin`.

## Getting started

1. Install dependencies with `npm install`
2. Set `EXPO_PUBLIC_API_BASE_URL`
3. Set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID` if you want native Google sign-in
4. For layout-only browser checks, run `npm run web`
5. For real Android auth/session testing, use a native build:
   - local Android development build: `npm run android:native`
   - internal APK build: `npm run build:android:preview`

## Android build notes

- Native Google sign-in does not run inside Expo Go.
- Browser preview is useful for UI checks, but not for native auth, secure storage, or final Android validation.
- `eas.json` now defines:
  - `development` for development-client testing
  - `preview` for internal APK sharing
  - `production` for Play-ready builds
- Before production, make sure Google Cloud has:
  - Android OAuth client for `com.decide.mobile`
  - debug SHA-1 for local testing
  - release SHA-1 for production signing

See [docs/android-qa-release-checklist.md](./docs/android-qa-release-checklist.md) before shipping.

## Suggested environment

```env
EXPO_PUBLIC_API_BASE_URL=http://127.0.0.1:3001
EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID=your-google-web-client-id.apps.googleusercontent.com
EXPO_PUBLIC_WEB_APP_URL=https://your-decide-web-url
```

For real-device Android testing over USB, keep backend access on `adb reverse` and use the loopback base URL above:

1. `adb reverse tcp:3001 tcp:3001`
2. start the backend on port `3001`
3. run the Expo dev client from `C:\Users\HP\dm`

If you want to test the web-owned admin handoff on the phone in a development setup:

1. run the web app on port `3000`
2. `adb reverse tcp:3000 tcp:3000`
3. open the admin handoff from the mobile account surface

This is the current live Decide mobile testing path when direct phone-to-laptop networking is unreliable.
