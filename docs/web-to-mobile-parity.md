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
- `/deals`
- `/deals/today`
- `/saved`
- `/alerts`
- `/account`
- auth routes

Current shell alignment:

- the bottom nav now matches the four primary web mobile destinations
- `Saved`, `Alerts`, and `Account` remain secondary routes instead of primary tabs
- account rediscovery now lives in the shell-level top-right account menu, which also surfaces `Watchlist` and `My Alerts`
- compare tray behavior stays mounted at the app-shell level while browsing, detail, and advisor flows, but it should step out of the way on `Saved`, `Alerts`, `Account`, and the dedicated `Compare` route itself

Remaining shell difference:

- web admin access still lives on the website; mobile admin is not part of the shipped native shell

## Precise parity classification

| Web feature | Source files | Mobile parity target | Notes |
| --- | --- | --- | --- |
| Guided assistant | `src/app/(app)/assistant/page.tsx`, `src/components/assistant/AssistantShell.tsx`, `src/components/assistant/ResultsPanel.tsx`, `src/hooks/useAssistant.ts`, `src/store/assistantStore.ts` | Exact parity with native adaptation | Highest-priority flow. Must preserve guided vs AI mode toggle, step indicator, iOS brand skip logic, results hierarchy, fallback states, and compare integration. |
| AI agent | `src/components/assistant/AgentPanel.tsx`, `src/hooks/useAgent.ts` | Exact parity with native adaptation | Must preserve free-form prompt box, catalog-derived brand understanding, Nigerian budget parsing, natural compare phrasing beyond `vs`, closest-match fallback behavior, ambiguous candidate resolution, mobile-first comparison cards with tracked configuration context, presentation cards, reasons, tradeoffs, alternatives, comparison rows, and action buttons. Mobile should call the backend assistant contract rather than reimplementing separate native brand/budget parsing. |
| Browse phones | `src/app/(app)/phones/page.tsx`, `src/components/phone/PhoneFilters.tsx`, `src/components/phone/PhoneGrid.tsx`, `src/components/phone/PhoneCard.tsx` | Exact parity with native adaptation | Preserve search, OS filter, brand filter, budget filter, empty/error states, card anatomy, compare toggle, save button, and pricing/risk presentation. |
| Phone detail | `src/app/(app)/phones/[slug]/page.tsx`, `src/components/phone/PriceAlertButton.tsx`, `src/components/phone/ReviewList.tsx`, `src/lib/priceVerdict.ts`, `src/lib/marketConfidence.ts`, `src/lib/bestAlternative.ts`, `src/components/shared/PriceDisplay.tsx`, `src/components/market/BestAlternativePanel.tsx` | Exact parity with native adaptation | Preserve breadcrumb intent conceptually, hero area, gray-market warning, price block, price fairness verdicts, market-confidence signal, best-alternative advisory panel, Decide scores, spec sheet, price alert, local support note, and reviews. |
| Compare | `src/app/(app)/compare/page.tsx`, `src/components/layout/CompareTray.tsx`, `src/store/compareStore.ts` | Exact parity with native adaptation | Preserve compare tray, two-phone model, compare entry points, score section, price section, specs section. Side-by-side web layout should become native-friendly stacked or tabbed comparison on smaller screens. |
| Analyze | `src/app/(app)/analyze/page.tsx`, `src/components/analyzer/AnalyzerPanel.tsx` | Exact parity with native adaptation | Preserve search-select-analyze flow, budget presets, custom budget entry, usage choices, verdict card, dealbreaker card, and alternatives section. |
| Daily deals | `src/app/(app)/deals/today/page.tsx`, `src/app/(app)/deals/page.tsx`, `src/components/deals/DealCard.tsx`, `src/lib/priceVerdict.ts` | Native parity with source-of-truth API | Preserve daily shortlist vs full radar distinction, tracked drop cards, price-drop fairness verdicts, verdict/detail/compare paths, empty state, and retention loops for watchlist, alerts, and compare. |
| Brands | `src/app/(app)/brands/page.tsx` | Direct parity | Straightforward native screen. Secondary priority. |
| Watchlist | `src/app/(app)/saved/page.tsx`, `src/components/phone/SaveButton.tsx`, `src/types/watchlist.ts`, `src/lib/watchDecision.ts` | Live parity with native adaptation | Mobile now consumes `/watchlist/me` instead of only the old saved-phone list. The screen includes saved count, alert coverage, recent movers, ownership signals, decision plans, smart compare pairs, alert creation, and watchlist removal. |
| My Alerts | `src/app/(app)/alerts/page.tsx`, `src/components/phone/PriceAlertButton.tsx`, `src/lib/watchDecision.ts` | Live parity with native adaptation | Alerts are account-owned and now read together with Watchlist context: target/current/gap, focused variant, target-reached state, ownership-aware next action, compare handoff, and smart next-alert suggestions for unprotected watched phones. |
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
  - `Watchlist`
  - `My Alerts`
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

Current mobile inheritance progress:

- DM Advisor AI Agent now mirrors the web/API presentation shape for variant-aware compare answers.
- Suggested next actions are interactive mobile cards instead of passive text.
- Guided brand selection now prefers live catalog brands, so new active brands like Oppo/Vivo can appear without another app code edit.
- Browse filters now inherit active catalog brands too.
- Browse now uses the same discovery-style catalog loading as web, so All OS / All brands / All budgets and individual brand filters show the catalog instead of looking empty until search.
- Browse, detail, and compare now expose trusted-store freshness context so mobile does not flatten old Jumia/Slot checks into timeless prices.
- Compare winner labels now use actual phone names instead of raw Phone A/Phone B language where the result data is available.
- Compare now inherits the web distribution lane in native form: share comparison, share/copy the public web compare link through the native share sheet, open the public compare page, and share a compact snapshot-style summary for messaging apps.
- Compare now carries the newer backend decision context too, so Android-vs-iPhone comparisons can show a proper context call with category strengths instead of forcing a misleading spec-only winner.
- Watchlist now inherits the web retention hub: `/watchlist/me`, alert coverage, recent price movement, ownership signals, smart compare suggestions, and deterministic next actions.
- My Alerts now inherits the web alert layer: alerts are shown with watchlist context, target/current gap, focused variant context, ownership-aware guidance, and smart next-alert suggestions for unprotected watched phones.
- DM now has native decision routes for `/used/[slug]`, `/buy-now-or-wait/[slug]`, `/still-worth-it/[slug]`, and `/price-history/[slug]`.
- Those screens consume the same API truth used by web where available: editorial buy/wait, editorial still-worth-it, and market price-history endpoints.
- Phone detail now keeps users inside the native app for used safety, buy/wait, still-worth-it, and full price-history paths instead of handing those core decision flows back to web.
- Analyze now inherits the web journey chooser, so users can pivot to Advisor, Compare, today's live deals shortlist, or the native used checker before filling the analyzer form.
- Compare now inherits the web landing experience when no pair is selected: hero context, journey cards, live-deals entry, and suggested head-to-head starting points from the catalog.
- DM now has native `/deals/today` and `/deals` routes backed by the same `/market/deals/radar` API used by web, including daily shortlist stats, tracked drop cards, verdict/detail actions, full-radar handoff, and retention paths for watchlist, alerts, and compare.
- DM now has a native `/used/checker` safety entry for tokunbo/used offers, with a quick AI Agent handoff and baseline inspection checks.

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

## Mobile v1.0.2 live follow-up queue

Any future `decide-web` change that affects a user-facing mobile-owned flow should be recorded here before the mobile app is rebuilt. The live follow-up parity carry-forward from web has now been implemented in `dm` code for the next APK/AAB build:

- Add explicit native sign-in gates for account-owned surfaces:
  - save/watchlist
  - price alerts
  - result history
- Preserve the originating native screen after login/register, matching the web callback behavior now used by save/watchlist.
- Add the assistant result-history prompt to native recommendation results:
  - signed-out users should be prompted to sign in/create an account before leaving the result
  - signed-in users should be able to save a recommendation snapshot
- Add a native result-history screen or account-section entry that shows saved recommendation snapshots.
- Add Decide contact email visibility in native support/about/legal surfaces:
  - default support email: `support@decide.com.ng`
  - keep the value configurable if a native env/config layer is introduced for support contact details.
- Make Alert Pro pricing explicit in the native alert setup and alert-plan surfaces:
  - show `N500 / 30 days` before checkout
  - use price-aware upgrade buttons such as `Upgrade for N500`
  - avoid making users discover the price only after opening payment checkout.
- Keep native price-source wording aligned with the current web copy:
  - use tracked-price language instead of scraped-price language
  - avoid promising a fixed 6-hour update cycle when updates may come from manual or operator-triggered checks.
- Add a native feedback entry point matching the new web feedback widget:
  - allow anonymous feedback by default
  - optional contact if the user wants a reply
  - include categories such as wrong price, bad recommendation, missing phone, app issue, and payment/Alert Pro
  - attach native screen/device context automatically when submitting.
- Carry over the smarter compare decision context:
  - show Android-vs-iPhone context calls when the result is not an honest simple winner
  - surface category strengths for each phone
  - use the backend summary headline/subheadline in shareable compare snapshots.
- Carry over the website's practical "How to use Decide" guide:
  - explain Home, Advisor, Browse filters, Watchlist, Alerts, and Compare in simple language
  - clarify that the round name-letter button opens account options and Watchlist
  - remind users to tap phone cards for detail pages before setting alerts or comparing
- Match the full website deals radar by showing all returned marketplace leads on the full marketplace screen, while keeping compact/home lists short.
- Keep live-drop and Jiji lead counts aligned with the broader radar fetches so preview surfaces do not imply that Decide only found the first small batch.
- Carry over the website price fairness verdict layer:
  - show `Great deal`, `Fair price`, and `Overpriced` badges only where trusted tracked-store data supports the claim
  - keep store-level verdicts on phone detail price rows so a higher Jumia/Slot price can be flagged against the tracked range
  - show deal-card price-drop verdicts on daily/full deals radar cards
  - preserve cautious copy for weak data rather than implying certainty
- Carry over the website market-confidence signal in tracked price blocks:
  - classify current trusted-store context as `Trusted-store consistency`, `Stable price`, `Unstable price`, `Suspicious spread`, or `Weak stock`
  - use stock count, trusted-store coverage, freshness, and store spread rather than raw price alone
  - explain when a spread may mean variant mismatch, stale listings, seller issues, or temporary stock distortion
  - keep weak-stock and one-store cases cautious so users do not over-trust thin data
- Carry over the new iPhone buying note on iPhone detail and guide surfaces:
  - explain that storage, region code, battery health, SIM/eSIM support, Face ID, warranty, source, and repair history can make two units with the same model name cost different amounts
  - keep the wording buyer-friendly and Nigeria-specific
- Carry over the website's `Best alternative right now` phone-detail panel:
  - choose a nearby tracked candidate from the current catalog rather than a static related-phone list
  - allow cross-OS pressure tests, especially iPhone vs Android value checks, when the price lane and scores justify it
  - show why the alternative deserves a look, what not to ignore, current tracked price context, and a direct Compare action
  - keep the copy advisory and cautious rather than presenting the alternative as a guaranteed better buy
- Carry over the website used-phone scam/risk indicator layer:
  - show common scam indicators on the used checker before users open a model guide
  - show model-specific risk cards on `/used/[slug]`, including gray-market risk, old-stock claims, weak repair support, iCloud/FRP locks, IMEI/network checks, region/software issues, and hidden repair history
  - keep Nigeria-specific seller language such as tokunbo, UK/US used, converted, locked, activation, and repair-story checks
  - use clear risk tones such as high risk, verify hard, watch closely, and lower risk
- Carry over the website's new pricing-intent landing surfaces built from tracked-store data:
  - web now exposes dedicated pages for `/phones/[slug]/price-history`, `/phones/[slug]/cheapest-price`, `/phones/[slug]/price-in-nigeria-today`, `/phones/[slug]/price-drop`, `/phones/[slug]/price-in-jumia`, and `/phones/[slug]/price-in-slot`
  - mobile does not need one-to-one SEO routes, but it should preserve the same intent coverage inside native detail and decision flows
  - native detail should eventually expose direct paths for buyers asking "price history", "cheapest price", "today's price", "has the price dropped", and store-specific Jumia/Slot reads for the selected variant
  - keep the wording advisory and buyer-search-friendly so web remains the acquisition machine while mobile stays the owned-experience counterpart

Build note:

- These are mobile UI/app behavior changes, so they require a new APK/AAB build before users receive them.
- The code implementation is done and passes `npm run typecheck`.
- The next Android package should be user-facing `v1.0.2`; EAS remote versioning may still own the internal Android `versionCode`.
- The `v1.0.2` APK candidate disables Android backup, keeps native tokens in `expo-secure-store`, enables release shrinking/minification, and turns off the development network inspector.
- Once packaged, upload the new APK to `decide-web` and update the visible APK upload date there. Keep the public version/package unchanged unless a release intentionally bumps them.
