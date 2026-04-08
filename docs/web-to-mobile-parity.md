# Decide Web-to-Mobile Parity Map

## Source of truth

The React Native app must follow `decide-web` as the canonical product reference for:

- information architecture
- screen hierarchy
- user flows
- UI seriousness and tone
- recommendation presentation structure
- API usage patterns

The mobile app should not reuse Next.js UI code directly, but it should recreate the same product faithfully in native components.

## Route and shell audit

### Web route groups

- Marketing:
  - `/`
  - `/about`
  - `/how-it-works`
- App:
  - `/assistant`
  - `/phones`
  - `/phones/[slug]`
  - `/brands`
  - `/compare`
  - `/analyze`
  - `/saved`
  - `/alerts`
  - `/account`
- Auth:
  - `/login`
  - `/register`
  - `/forgot-password`
  - `/reset-password`
- Admin:
  - `/admin/*`

### Web app shell

The app shell is defined primarily by:

- `src/app/(app)/layout.tsx`
- `src/components/layout/Navbar.tsx`
- `src/components/layout/MobileNav.tsx`
- `src/components/layout/CompareTray.tsx`

The important product truth is:

- the app-facing experience is not centered around a generic dashboard
- the assistant is a first-class route
- the mobile bottom nav in web uses:
  - `Advisor`
  - `Browse`
  - `Analyze`
  - `Compare`
- `Saved`, `Alerts`, and `Account` are important features, but they are not primary bottom-nav destinations in the current web source of truth

## Current mobile shell status

The live Expo app now follows the web shell much more closely.

Current mobile routes:

- `/assistant`
- `/phones`
- `/phones/[slug]`
- `/brands`
- `/compare`
- `/analyze`
- `/saved`
- `/alerts`
- `/account`
- auth routes

Current shell alignment:

- the bottom nav now matches the four primary web mobile destinations
- `Saved`, `Alerts`, and `Account` remain secondary routes instead of primary tabs
- account rediscovery now lives in the shell-level top-right account menu, which also surfaces `Saved` and `Alerts`
- compare tray behavior stays mounted at the app-shell level while browsing, detail, and advisor flows, but it should step out of the way on `Saved`, `Alerts`, `Account`, and the dedicated `Compare` route itself

Remaining shell difference:

- web admin access still lives on the website; mobile admin is not part of the shipped native shell

## Precise parity classification

| Web feature | Source files | Mobile parity target | Notes |
| --- | --- | --- | --- |
| Guided assistant | `src/app/(app)/assistant/page.tsx`, `src/components/assistant/AssistantShell.tsx`, `src/components/assistant/ResultsPanel.tsx`, `src/hooks/useAssistant.ts`, `src/store/assistantStore.ts` | Exact parity with native adaptation | Highest-priority flow. Must preserve guided vs AI mode toggle, step indicator, iOS brand skip logic, results hierarchy, fallback states, and compare integration. |
| AI agent | `src/components/assistant/AgentPanel.tsx`, `src/hooks/useAgent.ts` | Exact parity with native adaptation | Must preserve free-form prompt box, ambiguous candidate resolution, presentation cards, reasons, tradeoffs, alternatives, comparison rows, and actions. |
| Browse phones | `src/app/(app)/phones/page.tsx`, `src/components/phone/PhoneFilters.tsx`, `src/components/phone/PhoneGrid.tsx`, `src/components/phone/PhoneCard.tsx` | Exact parity with native adaptation | Preserve search, OS filter, brand filter, budget filter, empty/error states, card anatomy, compare toggle, save button, and pricing/risk presentation. |
| Phone detail | `src/app/(app)/phones/[slug]/page.tsx`, `src/components/phone/PriceAlertButton.tsx`, `src/components/phone/ReviewList.tsx` | Exact parity with native adaptation | Preserve breadcrumb intent conceptually, hero area, gray-market warning, price block, Decide scores, spec sheet, price alert, local support note, and reviews. |
| Compare | `src/app/(app)/compare/page.tsx`, `src/components/layout/CompareTray.tsx`, `src/store/compareStore.ts` | Exact parity with native adaptation | Preserve compare tray, two-phone model, compare entry points, score section, price section, specs section. Side-by-side web layout should become native-friendly stacked or tabbed comparison on smaller screens. |
| Analyze | `src/app/(app)/analyze/page.tsx`, `src/components/analyzer/AnalyzerPanel.tsx` | Exact parity with native adaptation | Preserve search-select-analyze flow, budget presets, custom budget entry, usage choices, verdict card, dealbreaker card, and alternatives section. |
| Brands | `src/app/(app)/brands/page.tsx` | Direct parity | Straightforward native screen. Secondary priority. |
| Saved phones | `src/app/(app)/saved/page.tsx`, `src/components/phone/SaveButton.tsx` | Live parity with native adaptation | Saved syncing is now account-backed on mobile and should stay reachable from account-linked entry points as well as phone surfaces. |
| Alerts | `src/app/(app)/alerts/page.tsx`, `src/components/phone/PriceAlertButton.tsx` | Live parity with native adaptation | Alerts are now account-owned on mobile. Creation from detail and management from the dedicated alerts route should remain discoverable through the shell account menu. |
| Account | `src/app/(app)/account/page.tsx` | Live parity with native adaptation | Account is a secondary shell destination. Mobile should keep it reachable through top-level profile or overflow access instead of promoting it into the primary bottom nav. |
| Auth | `src/app/(auth)/*`, `src/lib/auth.ts` | Native rewrite required | Must not reuse NextAuth UI/session model. Mobile now has native login, register, forgot-password, and reset-password screens, with tokenized reset handling verified on Android for invalid and expired link states. Post-auth routing should return the user to the originating screen and fall back to `Advisor`, not `Account`, and Android native Google sign-in should reopen the chooser instead of silently locking the user to the last Gmail. Real-device QA now also confirms that signing out, choosing a different on-device Gmail, and switching back again all honor the selected Google identity cleanly. The live backend also now has verified login lockout, reset-abuse blocking, session revocation after reset, and persisted audit events backing those flows. |
| Marketing pages | `src/app/(marketing)/*` | Web-only for initial mobile build | Useful later as native marketing/onboarding inspiration, but not part of the core authenticated app parity target. |
| Admin | `src/app/admin/*` | Web-owned with browser handoff | Do not build a parallel native admin shell. Preserve discoverability through account/overflow access, and open the real web admin in browser when `EXPO_PUBLIC_WEB_APP_URL` is configured. Development builds may also hand off to the local `/admin` web path on port `3000` for device QA. |

## Reusable UI and interaction patterns that must survive

The following web patterns are important enough to be treated as reusable native building blocks:

- phone cards
- compare tray state and compare toggle interactions
- price display blocks
- availability / gray-market risk warnings
- local support notes
- score bar groups
- recommendation result cards
- collapsible explainability sections
- alert creation flow
- saved-state nudges for guests
- review list and review submission
- assistant mode toggle
- guided step indicator

## Native adaptation rules

These should adapt to native conventions without changing the product meaning:

- URL-search-param-driven filters become screen state or bottom sheets
- server-rendered page boundaries become client-side screens
- compare side-by-side tables become stacked cards, segmented controls, or horizontally paged views on narrow devices
- modal portals become native sheets/modals
- hover states become press states
- breadcrumb presentation can simplify on mobile, but route meaning should remain intact
- desktop search dropdowns become native search results lists or full-screen search states

## Backend and auth direction

The original account-linked parity blockers have now been addressed by the mobile auth contract and authenticated `/me` routes.

Current working rule:

- keep using secure account-backed routes for `saved`, `alerts`, `account`, and owned review actions
- keep Android native Google auth separate from the web OAuth client configuration
- keep post-auth landing tied to the originating route, with `Advisor` as the default fallback when no route is being resumed
- continue treating admin as web-only unless the native product explicitly grows a dedicated admin surface

## Recommended mobile information architecture

Use the web app as the source of truth for the core shell:

- primary routes:
  - `assistant`
  - `phones`
  - `analyze`
  - `compare`
- secondary routes:
  - `phones/[slug]`
  - `brands`
  - `saved`
  - `alerts`
  - `account`
  - auth routes

Recommended native shell:

- bottom nav:
  - `Assistant`
  - `Browse`
  - `Analyze`
  - `Compare`
- top-right shell account access:
  - `Account`
  - `Saved`
  - `Alerts`
  - auth entry or sign-out actions as appropriate
- Advisor home modules:
  - use the first Assistant screen for secondary quick access that does not deserve a permanent tab
  - this is the right place for future non-tab destinations that still benefit from homepage discovery

This matches the existing web mobile navigation model much more closely than the current scaffold.

## Build order

### Phase 1

- app shell
- assistant guided flow
- AI agent flow
- browse phones
- phone detail
- compare tray + compare screen
- analyze screen

### Phase 2

- brands
- save button UX
- alert flow
- reviews display and submission
- account-linked mobile parity once secure auth landed

## Final audit conclusion

The web app already provides a strong and usable source of truth for the Android app.

The correct path is not to continue improvising on the current generic scaffold.
The correct path is to rebuild the mobile app around the real Decide app shell and the real Decide decision flows:

- assistant
- AI agent
- browse
- detail
- compare
- analyze

with exact product parity where possible, native adaptation only where necessary, and admin-specific surfaces still intentionally kept on the web.

## Next-phase rule

The next feature phase goes beyond core app-parity work.

For the following feature families:

- Daily Price Drop Radar
- Still Worth It
- Buy Now or Wait
- Used Phone Safety Checker
- Phone Longevity Score
- role-based discovery
- Watchlist + Smart Alerts
- Repair Cost + Support Reality
- Resale Value Tracker
- decision-relevant phone news

the working rule is:

- backend truth first
- website implementation second
- mobile adaptation third

This means `decide-web` becomes the active source of truth for the next acquisition-facing product wave, while mobile pauses new feature expansion until the web and backend version of that truth is stable.
