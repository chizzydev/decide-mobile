# Decide Mobile Phase Status

## Current decision

Phase 1 is frozen as stable for now.

This means the public-core Decide mobile experience is treated as the current stable baseline while additional production work continues in controlled chunks.

## Phase 1 stable baseline

The following routes and product flows are part of the current stable mobile baseline:

- `/(app)/(tabs)/assistant`
- `/(app)/(tabs)/phones`
- `/(app)/(tabs)/analyze`
- `/(app)/(tabs)/compare`
- `/(app)/phones/[slug]`
- `/(app)/brands`
- `/(auth)/login`
- `/(auth)/register`
- `/(auth)/forgot-password`
- `/(auth)/reset-password`

Stable user-facing coverage includes:

- guided assistant flow
- AI agent flow
- browse/search/filter flow
- phone detail
- compare tray and compare screen
- analyze flow
- brand catalog and brand-to-browse continuity
- shell-level account rediscovery through the top-right account menu
- authenticated saved-phone sync
- account-owned alert creation and management
- authenticated review writing and personal review removal
- mobile account profile/password/security management
- Android-native Google sign-in and Google re-auth for destructive account flows
- public reviews display and reporting

## Latest Android QA truth

Recent real-device QA on a Redmi 13C has now confirmed:

- signed-in save and unsave sync behaves correctly without false error states
- review create and personal review removal work on-device
- populated two-phone compare loads correctly from the real tray flow
- the compare tray stays available while browsing and adding phones, but no longer overlays the dedicated compare screen itself
- shell-level account menu entry into `Saved` and `Alerts` returns cleanly to `Advisor` with Android back
- current-device sign out works, and the signed-out shell switches back to the compact `Sign in` state
- the signed-out `Saved` flow now returns to `Saved` after Google sign-in instead of dropping the user onto a generic screen
- account session security now works on-device, including loading the session list, revoking one stale session, and revoking all other sessions
- Google-linked accounts now show neutral password guidance instead of a misleading red error state on the Account screen
- the mobile reset-password route is now a real native form instead of a placeholder, and invalid or expired reset-link states were verified on-device
- backend auth-service and auth-security tests now pass for password reset hardening, including reset rejection, reset abuse blocking, and session revocation after successful reset
- live backend auth-security behavior is now verified against the running server too: repeated failed mobile sign-ins trigger account lockout, invalid reset attempts escalate into network blocking, and the audit log persists the related login, reset, session, and lockout events
- admin audit coverage remains web-only, but the backend route and stored audit events are live and aligned with the current security model
- mobile now has stronger admin discoverability support too: admin users see a web-referenced admin handoff in account surfaces, using the real web admin URL when `EXPO_PUBLIC_WEB_APP_URL` is configured and falling back to the local `/admin` dev path on port `3000` during development builds
- auth/session lifecycle is now more production-safe on Android: cold start no longer drops a valid stored session just because the network or backend is temporarily unavailable, foreground resume now revalidates the current session, and auth-backed query cache is cleared only when the session is truly invalidated
- auth requests now use a client-side timeout guard too, so startup and resume no longer risk hanging forever on a stalled backend call before the app can leave its loading state
- temporary backend-loss UX is now cleaner on mobile too: Browse no longer buries its catalog error under a secondary helper panel, and shared transport failures now surface one consistent Decide-facing connection message instead of raw `Network request failed` text
- phone-detail action recovery is now stronger too: the price-alert sheet keeps create success and failure notices visibly above its sticky footer, new alerts invalidate the account alerts list immediately, and owned-review actions now surface their success or failure state inside the review card instead of failing silently
- the connected success path is also verified on-device now: a detail-page alert creation appears immediately on `My alerts`, stale action errors clear after a healthy reload, and the account alerts screen returns cleanly to the empty state again after removing the test alert
- account-owned list recovery is now cleaner too: `Saved` and `Alerts` clear stale top-level action errors after a healthy refetch, keep cached content visible instead of collapsing into duplicate error states during a failed remove action, and shared empty/error action buttons now stack on tighter Android widths
- auth landing and Google account choice now behave more like a normal production app too: when auth starts from a shell or product surface, mobile now returns to the originating route and falls back to `Advisor` instead of defaulting to `Account`, and Android native Google sign-in now reopens the system account chooser instead of silently reusing the last Gmail
- multi-account Google switching is now verified on-device too: signing out, choosing a different on-device Gmail, and then switching back to the original Google account all land cleanly on `Advisor` with the selected Decide identity instead of replaying the previous session
- the intermittent `Open debugger to view warnings` pill seen during dev-client QA is currently tied to dropped Expo bridge state, not a confirmed stable app-runtime warning; with both `adb reverse tcp:3001 tcp:3001` and `adb reverse tcp:8081 tcp:8081` healthy, a cold Redmi launch showed no persistent warning overlay and no warning-level React Native log output
- a compact signed-in release smoke pass now also holds on the Redmi: shell account identity loads correctly, `Alerts` and `Compare` empty states are healthy, `Analyze` setup renders correctly, and a live `Browse -> save -> Saved -> remove` cycle on `Google Pixel 10` completed cleanly before returning `Saved` to its current empty account state
- password reset email delivery is now aligned to the current mobile QA path too: for local Android testing, reset emails should open the backend handoff page at `http://127.0.0.1:3001/reset-password?token=...` over `adb reverse`, then continue into the native reset screen, and the reset email template itself now uses the current teal/white/black Decide treatment instead of the older legacy styling

## Public parity already pulled forward

Some product work that originally sat outside the earliest core-shell scope is already included in the live mobile build because it is public-safe and strengthens parity with the web app:

- brands
- synced save-button UX
- account-owned alert flow
- public reviews display

## Remaining intentionally staged areas

The mobile app is no longer waiting on the core secure auth contract. The remaining staged work is narrower and operational:

- native Google auth in Expo Go and browser preview still stays disabled because the real flow is Android-build-only
- full Android QA across secured flows
- broader automated test coverage for the new auth, alert, review, and session surfaces
- release hardening, build validation, and production walkthroughs

## Current next phase

With Phase 1 frozen as stable, the next production phase should focus on:

1. backend market-intelligence foundation for the next traffic, retention, and monetization phase
2. website-first implementation and design hardening across mobile-web and desktop surfaces
3. mobile adaptation only after the new backend and website truth stabilize

Current pause rule:

- do not start new mobile feature expansion for this phase until website frontend and backend work are in place
- mobile remains available for critical regressions only while backend and web lead the next wave

## Working rule

All future mobile work should continue to follow:

- [web-to-mobile-parity.md](C:\Users\HP\dm\docs\web-to-mobile-parity.md)
- [mobile-architecture.md](C:\Users\HP\dm\docs\mobile-architecture.md)
- [android-standards.md](C:\Users\HP\dm\docs\android-standards.md)
- [backend-mobile-support.md](C:\Users\HP\dm\docs\backend-mobile-support.md)
- [traffic-monetization-roadmap.md](C:\Users\HP\dm\docs\traffic-monetization-roadmap.md)
- [market-intelligence-architecture.md](C:\Users\HP\dm\docs\market-intelligence-architecture.md)
- [feature-priority-scorecard.md](C:\Users\HP\dm\docs\feature-priority-scorecard.md)
- [final-execution-guide.md](C:\Users\HP\dm\docs\final-execution-guide.md)
- [wave-1-implementation-plan.md](C:\Users\HP\dm\docs\wave-1-implementation-plan.md)
