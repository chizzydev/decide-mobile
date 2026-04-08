# Android QA And Release Checklist

Use this before calling the secured Android build ready for internal distribution or Play submission.

## 1. Environment

- Set `EXPO_PUBLIC_API_BASE_URL` to the real backend for the test target:
  - browser preview: `http://localhost:3001`
  - Android emulator: `http://10.0.2.2:3001`
  - physical Android device over USB: `http://127.0.0.1:3001` with `adb reverse tcp:3001 tcp:3001`
  - direct phone-to-laptop IP access is only a fallback when the network path is reliable
- Set `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`.
- Confirm backend `.env` includes:
  - `MOBILE_ACCESS_TOKEN_SECRET`
  - `MOBILE_REFRESH_TOKEN_SECRET`
- Confirm Supabase migrations have been applied:
  - `mobile_auth_sessions`
  - `006_account_owned_alerts.sql`
  - `007_google_sub_identity.sql`
  - `008_create_audit_events.sql`

## 2. Google Setup

- Google Cloud has an Android OAuth client for package `com.decide.mobile`.
- Debug SHA-1 is added for local development builds.
- Release SHA-1 is added before production or Play testing.
- Backend Google verification env is configured and working.
- Do not use Expo Go for native Google sign-in testing.

## 3. Build Profiles

- Local native Android build:
  - `npm run android:native`
- Internal APK build:
  - `npm run build:android:preview`
- Production build:
  - `npm run build:android:production`
- Production submit:
  - `npm run submit:android`

## 4. Core User Flows

- Email register works.
- Email login works.
- Forgot-password request works.
- Password reset works.
- Native Google sign-in works on Android build.
- Native Google sign-in shows the account chooser when multiple Google accounts exist on-device, instead of silently reusing the last Gmail.
- Signing out and choosing a different on-device Google account switches to the selected Decide account cleanly, and switching back to the previous Google account also restores the correct Decide identity.
- Google delete-account re-auth works on Android build.
- Profile update works.
- Password change works.
- Account delete works with typed `DELETE` and the correct re-auth path.

## 5. Decide Product Flows

- Browse loads real phones.
- Phone detail loads real prices/specs/reviews.
- Shell-level account access is clearly reachable from the top-right account menu.
- Saved phones, alerts, and account are discoverable through that secondary shell access without becoming bottom tabs.
- Signed-out account-owned entry points preserve their return path after login.
- Generic shell `Sign in` entry returns to the originating route and falls back to `Advisor` when there is no specific product route to resume.
- Save/unsave sync works for signed-in users.
- Account-owned price alerts can be created.
- Alert limit, cooldown, and duplicate protection behave correctly.
- Alerts list and delete work.
- A phone-detail alert creation appears immediately in `My alerts`, and removing that alert returns the screen cleanly to the empty state when no alerts remain.
- Review create/delete works for signed-in users.
- Compare tray persists through the expected route flow.
- Populated Compare loads with two real phones and the tray does not cover the dedicated Compare screen.
- Compare tray does not cover `Saved`, `Alerts`, or `Account`.
- Analyze and Assistant handoffs from detail work correctly.
- Brands routes prefill Browse correctly.
- Temporary backend-loss states show clean recovery UX:
  - Browse error state is not buried behind secondary helper content.
  - Saved and Alerts show friendly Decide connection copy instead of raw transport errors.
  - Restoring `adb reverse tcp:3001 tcp:3001` lets account-backed list screens recover via `Try again`.
  - Saved and Alerts keep cached list content visible during failed remove actions instead of replacing it with a second duplicate error state, and stale action errors clear after a healthy refetch.
  - Phone-detail save, alert, and review actions surface visible failure feedback instead of silently failing under a dropped backend connection.
  - The price-alert sheet keeps its action notice above the sticky footer, and successful alert creation invalidates the Alerts list immediately.
- Shared empty/error feedback cards stack their action buttons on tighter Android widths instead of forcing cramped two-button rows.

## 6. Session And Security QA

- Current Redmi 13C baseline already verified:
  - active sessions list loads
  - revoke one session works
  - revoke other sessions works
  - sign-out removes the current session correctly
  - tokenized reset-password route renders on-device
  - invalid and expired reset-link states are handled cleanly on-device
  - live backend failed-login lockout is active and blocks repeated mobile sign-in abuse with a `429`
  - live backend invalid-reset protection escalates from invalid-link errors into reset-attempt blocking
  - auth and session security events are being written into backend audit storage for admin review
  - cold start no longer wipes a stored session during transient backend or network failures
  - app foreground resume now revalidates the session instead of waiting for a random later request
  - stalled auth/session requests now fail with a timeout instead of holding the startup loading state indefinitely
  - a compact signed-in smoke pass across shell identity, Saved, Alerts, Compare, and Analyze now completes cleanly on the current build, including a live save/remove round-trip from Browse back into Saved
- Release reminder:
  - run one fresh end-to-end credentials-account reset email -> reset completion pass before calling the Android build fully ready
  - on local Redmi QA, the reset email button should open the backend handoff page over `adb reverse` first, then continue into the native `decide://reset-password?...` screen
- Active sessions list loads.
- Revoke one session works.
- Revoke other sessions works.
- Sign-out removes the current session correctly.
- Password reset revokes old mobile sessions.
- Failed login lockout triggers after repeated abuse.
- Invalid refresh abuse triggers protective blocking.
- Reset abuse protections trigger after repeated invalid activity.
- Admin audit screen shows:
  - auth failures
  - lockouts
  - reset abuse
  - alert/review/account audit events

## 7. Release Hardening

- `app.json` version and Android `versionCode` are correct.
- `package.json` version stays in sync with release intent.
- Production API base URL is not localhost.
- No debug/test credentials remain in app config.
- No unnecessary Android permissions were added.
- App identity remains `com.decide.mobile`.
- Google Play target API policy is satisfied before submission.
- Internal preview APK is tested before production build.

## 8. Known Current Scope

- Android is the primary native target right now.
- Browser preview remains useful for UI checks, not native auth validation.
- iOS native Google auth is not yet part of the shipped path.
- In dev-client USB QA, a temporary `Open debugger to view warnings.` pill can be caused by a dropped Expo bridge on `8081`; current Redmi checks did not reproduce a persistent app-runtime warning once the reverse tunnel was restored.
