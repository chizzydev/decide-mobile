# Decide Mobile Phase Status

## Current decision

Phase 1 is frozen as stable for now.

This means the public-core Decide mobile experience is treated as the current stable baseline while additional production work continues in controlled chunks.

Shared truth note:

- web/api Advisor AI Agent brand parsing now comes from active catalog brands plus a small alias layer, with Nigerian budget parsing, intent detection, RAM constraints, closest-match fallbacks, and clean ambiguity handling for analyze/compare; the mobile inheritance lane should consume this backend assistant contract rather than rebuilding separate brand/budget logic in native code
- mobile bottom-tab parity now includes Analyze as a primary destination beside Home, Advisor, Browse, and Compare, matching the latest web mobile navigation cleanup.

- web/api phone payloads now normalize older mojibake punctuation in catalog notes before rendering, so the future mobile inheritance lane should consume the cleaned payload shape rather than preserve any legacy `â€` text assumptions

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
- website and mobile Google auth are now aligned too: the backend now accepts the legitimate configured Google audiences needed by both surfaces, and website login/register explicitly reopens the Google account chooser after a denied attempt instead of silently replaying the same account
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

## Mobile v1.0.2 live follow-up build

The next public APK is now prepared as `v1.0.2`. This build carries forward the website changes that affect account-owned retention, pricing clarity, support, feedback flows, marketplace depth, and first-time-user guidance:

- native sign-in gates for save/watchlist, alerts, and result history
- post-auth return-to-origin behavior for save/watchlist/login/register flows
- assistant results prompt to sign in or save the recommendation result
- native result-history surface for saved recommendation snapshots
- support/contact email visibility using `support@decide.com.ng` unless a different production email is configured
- visible Alert Pro pricing in native alert setup and plan-status surfaces:
  - show `N500 / 30 days` before checkout
  - use price-aware upgrade buttons such as `Upgrade for N500`
- tracked-price wording in native support/about/legal copy, matching web's current language and avoiding a fixed 6-hour update promise
- native feedback entry point aligned with the website feedback widget:
  - anonymous by default
  - optional contact for replies
  - category picker for wrong price, recommendation quality, missing phone, app issues, payment/Alert Pro, and other feedback
  - include native screen/device context with the submitted feedback
- mobile compare now consumes the newer backend decision context, including Android-vs-iPhone context calls, category strengths, and summary copy for shareable snapshots
- native Home now includes the practical "How to use Decide" guide, explaining Home, Advisor, Browse filters, Watchlist, Alerts, and Compare in simple steps
- the full mobile deals radar no longer caps marketplace cards at six items; compact/home surfaces still stay intentionally short
- native phone detail and deals should now inherit the website's price fairness verdict layer:
  - `Great deal`, `Fair price`, and `Overpriced` badges based on trusted tracked-store prices
  - store-level verdicts on price rows where enough tracked-store context exists
  - deal-card verdicts for meaningful live drops
  - cautious fallback wording when the price sample is too weak for a confident verdict
- native tracked-price blocks should inherit the website's market-confidence signal: `Trusted-store consistency`, `Stable price`, `Unstable price`, `Suspicious spread`, and `Weak stock`, based on stock count, trusted-store coverage, freshness, and store spread
- native iPhone detail and guide surfaces should carry the new iPhone pricing explanation, including storage, region code, battery health, SIM/eSIM support, Face ID, warranty, source, and repair-history context for Nigerian buyers
- native phone detail should inherit the website's `Best alternative right now` advisory panel, including current tracked price context, reason/caution bullets, cross-OS pressure tests where justified, and a direct Compare handoff
- native used checker and model-specific used guide screens should inherit the website's scam/risk indicator layer, including common scam patterns, model-specific lock/IMEI/region/repair checks, Nigeria-specific seller language, and explicit risk-tone badges

Implementation status:

- The earlier v1.0.2 parity items are implemented in the mobile codebase.
- The advisory carry-forward pass is now implemented in native screens too: price fairness verdicts, market-confidence, iPhone pricing-note coverage through the must-check panels, best-alternative phone detail guidance, and used-phone scam/risk indicators.
- The daily and full market radar routes now request the broader live-drop and Jiji lead sets, while compact Home previews remain intentionally short.
- `npm run typecheck` passes for this parity pass.
- Android release hardening for this APK candidate is now applied:
  - Android backup is disabled with `allowBackup=false`.
  - Native session tokens remain stored through `expo-secure-store`.
  - release minification and resource shrinking are enabled.
  - development network inspector is disabled in the production Gradle settings.
- Remaining release work is packaging/signing the `v1.0.2` APK/AAB and replacing the downloadable APK on `decide-web`.

Carry-forward rule:

- When a new `decide-web` change affects a mobile-owned user flow, document it in `docs/web-to-mobile-parity.md` and this live follow-up queue before deciding whether it deserves an immediate mobile rebuild.
- Website-only changes, admin changes, and API-only production configuration changes should not automatically force a new mobile build.

## Current implementation map

The approved feature families now look like this:

- `Price Intelligence Engine`
  - status: substantially implemented
  - already in: price history, deals radar, deals today, budget deal pages, phone-detail price intelligence
  - remaining: deeper current-store truth, variant cleanliness, freshness, and provenance
- `Purchase Verdict Engine`
  - status: implemented
  - already in: `Buy now or wait`, `Still worth it`, verdict continuity on phone/detail/deals flows
  - remaining: mostly data-quality and continuity work, not missing core surfaces
- `Indexable Comparison Landing Pages`
  - status: implemented
  - already in: canonical compare routes, compare summary, ownership layer, structured-data/SEO continuity
  - remaining: deeper configuration-aware compare continuity and better public distribution/share behavior
- `Watchlist + Smart Alerts`
  - status: implemented in meaningful form
  - already in: watchlist, alerts, save/alert continuity, retention panels
  - remaining: stronger configuration-aware truth and cleaner watchlist/alert follow-through
- `Used Phone Trust Layer`
  - status: implemented in approved lite form
  - already in: used guides, used checker, inspection/trust flow
  - remaining: deeper model coverage and stronger data-backed guidance
- `Longevity / Support / Resale Signals`
  - status: implemented as shared supporting intelligence
  - already in: verdicts, compare, deals, phone detail, homepage/discovery surfaces
  - remaining: broader and more consistent reuse across all relevant flows

The serious unfinished work is now mostly a second wave under those families:

- `Variant & Store Truth Layer`
  - covers variant-aware prices, current-offer truth, tracked-store clarity, and configuration-aware public flows
- `Image Reliability & Asset Sourcing`
  - covers trusted product-page-first recovery, local image storage, fallback repair, and manual overrides
- `Operator Quality & Catalog Exception Layer`
  - covers the quality dashboard, operator queue, price exceptions, and manual image exception handling
- `Catalog Authority & Coverage Layer`
  - covers official-source lineup/spec cleanup, missing rows, weak-brand handling, and catalog confidence

## Worthwhile next public extensions

One worthwhile follow-through feature after the current truth layers stabilize is:

- `Compare Distribution & Sharing`
  - compare pages are already canonical and shareable by URL, so they are the natural first place to add richer distribution
  - the right order is likely:
    - explicit copy-link / native-share support
    - stronger Open Graph / social-share presentation
    - downloadable compare snapshot/card, and only later anything heavier like PDF export
  - this is a good idea, but it should sit behind the current variant/store/image truth work so we do not distribute fuzzy compare states more aggressively than we can defend

Current Wave 1 progress:

- backend Wave 1 implementation has now started in `C:\Users\HP\decide-api`
- the first live-computed market API slice is in place without snapshot tables yet
- `/api/v1/market/phones/:slug/price-history` now serves tracked per-store history from the existing append-only `prices` ledger
- `/api/v1/market/deals/radar` now serves a public price-drop radar feed filtered by limit, OS, brand, max price, and minimum drop size
- this first slice intentionally proves the API shape on live data before introducing denormalized market snapshot jobs or tables
- the first website Wave 1 surfaces are now live in `C:\Users\HP\decide-web` too
- phone detail now renders a new price-intelligence section backed by the market history API
- `/deals` now exists as the first dedicated acquisition-facing price-radar route, and `Browse` now exposes an entry path into it
- the deals surface has now been strengthened into a broader acquisition hub rather than a thin single-feed page: `/deals` now splits the radar into a stronger hero, highlight insight cards, budget-specific drops, and store-specific cuts for Jumia and Slot
- `/deals/today` now exists as the tighter daily shortlist route, giving Decide both a broader live-radar page and a cleaner day-level entry point for search, sharing, and repeat checking
- deal cards now push buyers deeper into Decide-owned trust surfaces too by linking directly into `Buy now or wait` before the external store click, so commercial links no longer visually outrank Decide's own verdict layer on the deals route
- the deals and verdict cards now use an explicit `Decide first, store second` action hierarchy too: retailer exits are visually demoted beneath Decide-owned verdict, detail, and comparison steps so the website teaches trust before referral clicks
- the full tracked-price block now follows that same hierarchy on phone detail and recommendation surfaces too: store rows remain available, but the UI now frames them as retailer exits while pushing Decide-owned verdict and compare actions first
- budget-intelligence landing pages now exist too at `/deals/under/[budget]`, giving Decide indexable under-X routes that stay tied to the live deals engine instead of becoming stale generic budget content
- the first Used Phone Trust Layer slice is now live on the website too: `/used/[slug]` gives each phone a model-specific used-buying guide, and phone detail now surfaces that guide plus the previously-missed inline inspection toggle before store-price exits
- the trust layer is now discoverable too: a generic `/used/checker` hub is live, Analyze now points tokunbo/used buyers there, the analyzer result flow links into model-specific used guides, and budget pages now expose the checker alongside their other decision paths
- ownership signals are now surfaced much more explicitly on the website too: phone detail, `Buy now or wait`, and `Still worth it` now all expose a dedicated support/repair/resale panel so long-term ownership reality is visible before buyers default to raw specs or store exits
- the first retention slice is now live too: backend now exposes `/api/v1/watchlist/me`, and the website `Saved` route has been upgraded into a true watchlist hub that combines saved phones, alert coverage, recent price movement, and ownership signals instead of making users mentally merge `Saved` and `Alerts` themselves
- the website `Alerts` route now behaves like a smarter retention surface too: active alerts still manage normally, but the page now also pulls from the watchlist and highlights the saved phones that are still uncovered, especially when they have already started moving cheaper
- the new retention layer has now been live-QA'd against the running backend too: with disposable credentials accounts, Decide successfully moved through empty watchlist -> save phone -> watchlist enrichment -> create alert -> alert-covered watchlist -> delete alert -> remove saved phone, and the enriched watchlist item also returned real price plus ownership fields (`support`, `repair`, `resale`) as expected
- the website retention flow is now tighter too: watchlist cards can create a price alert inline instead of sending users back to phone detail, the uncovered-alert suggestions on `/alerts` use that same direct alert modal, and watchlist summary coverage now stays more consistent after alert create/delete actions
- the website retention UI is now clearer too: the inline alert buttons on `Saved` and `Alerts` use a proper visible primary trigger instead of hover-only styling conflicts, and the summary tiles now derive their unprotected count from the live watchlist items while labeling that state explicitly as `Unprotected saved`
- the website retention pages are now smarter decision hubs too: both watchlist cards and alert-suggestion cards surface a dedicated `Decide next move` panel that steers buyers into the right verdict, used-guide, compare, or timing step instead of leaving saved phones as passive storage
- the watchlist now also generates compare-ready pairs from the saved phones themselves, giving retained users an immediate path into canonical head-to-head pages once their shortlist starts to look like finalists
- those retention cards now also expose direct compare actions whenever another sensible shortlist counterpart exists, so users do not have to rely only on the separate compare-pairs sections before opening a head-to-head page
- the alerts page now treats active coverage more intelligently too: active alert cards surface current tracked price, target gap, and a dedicated `Decide next move` panel, while `/alerts` also generates compare-ready pairs from the phones already protected by live alerts so retained users can move naturally from monitoring into finalists
- browse and brand catalog cards now surface earlier discovery signals too: matching phones in the live radar show a `recently cheaper` cue, and cards now carry a lightweight Decide quick-take signal built from value, risk, age, and support data before the user even opens the detail page
- `Browse` now also surfaces stronger decision depth above the grid: current-result highlights now call out the value lead, support lead, lowest tracked entry, and a direct compare-next path so the page does more than show filters and cards
- brand pages now have stronger discovery depth too: instead of behaving like a hero plus filtered grid alone, they now surface lineup highlights, brand-specific live movers, and direct compare-ready paths inside the same brand lane
- those catalog cards also now link directly into the relevant verdict surface from the card footer, so `Browse` and brand pages no longer treat price intelligence and verdicts as hidden deeper layers
- those early discovery cards now also expose direct compare-next paths into likely nearby alternatives, so homepage featured phones, browse results, and brand grids can all push users straight into canonical head-to-head pages instead of relying only on the generic compare entry
- the shared discovery cards now also have better watchlist continuity: saving from homepage, browse, or brand cards no longer ends as a silent heart-state change alone, because the shared save control now offers an immediate `Open watchlist` path after a successful save
- homepage, Browse, and brand discovery surfaces now also teach the shortlist flow directly through a shared panel, so the save -> watchlist -> compare path is explained explicitly instead of being left to users to piece together from separate buttons and pages
- the website home page now surfaces that same Decide edge earlier too: the landing hero carries a live market-pulse panel, the featured-home discovery grid now inherits live-drop and verdict cues, and the homepage now gives new users a clearer start-path layer into Assistant, Deals, Analyze, or Compare without first digging through the catalog
- the backend purchase-verdict foundation is now live too, with `/api/v1/editorial/phones/:slug/buy-now-or-wait` and `/api/v1/editorial/phones/:slug/still-worth-it` computed directly from live phone, price, support, and resale signals
- phone detail now renders compact `Buy now or wait` and `Still worth it` teaser modules, and the first dedicated verdict routes now exist at `/buy-now-or-wait/[slug]` and `/worth-it/[slug]`
- the verdict pages themselves are no longer thin wrappers around a single card: they now use a stronger hero, explicit context badges, and a `decision loop` section that links back into phone detail, deals, and the paired verdict surface
- phone detail now also exposes that decision loop directly by linking from the verdict teaser area into the full `Buy now or wait`, `Still worth it`, `Deals today`, and compare flows instead of leaving the verdict pages as isolated dead-end pages
- compare is no longer only a temporary interactive tool: the backend now exposes `GET /api/v1/compare/:slug_a/vs/:slug_b`, and the website now has a canonical shareable path at `/compare/[leftSlug]/vs/[rightSlug]`
- the main `/compare` route now also uses the richer shared compare-summary surface and links directly to the canonical shareable page instead of keeping comparison results trapped behind query params
- compare now carries a deeper long-term ownership layer too: backend compare payloads include support, repair, and resale signals for both phones, and the website compare view now renders those signals as a dedicated ownership section instead of leaving buyers to infer them from raw specs alone
- the deals and budget-discovery layer now carries that ownership thinking earlier too: the backend radar payload includes per-phone support, repair, and resale signals, and deal cards now surface a compact long-term ownership read before the buyer exits to a store
- the deals and used-guide acquisition surfaces are now more connected internally too: deal cards now link into `Still worth it` and can jump straight into a canonical compare when another sensible rendered counterpart exists, while used-checker model cards now expose the same kind of direct verdict and compare paths instead of behaving like isolated guide stubs
- the deals surface now also feeds retention more directly: deal cards include an explicit `Save to watchlist` move, so a live drop can enter the save -> alert -> compare loop without making the user first leave the deals context for phone detail
- the deals surface now also feeds alert protection directly: deal cards expose `Set alert` inline, so timing-sensitive buyers can protect a live price drop from the deal surface itself instead of discovering alerts only later through watchlist or phone detail
- the broader deals stack now reinforces that retention loop at the page level too: `/deals`, `/deals/today`, and the budget routes now all point users back into Watchlist, Alerts, and Compare so the save -> protect -> compare flow is visible even before a buyer opens an individual deal card
- the homepage now carries that same ownership context earlier too: the market-pulse cards surface compact support, repair, and resale cues so first-time visitors feel Decide's after-purchase intelligence before they ever open a detail, verdict, or deals page
- the homepage showcase mix is now curated more deliberately too: instead of relying only on the raw featured ordering, it now builds a broader cross-brand starting set so one brand cannot quietly dominate the homepage, compare-entry suggestions, and used-checker discovery by accident
- the website acquisition layer is now stronger for search and sharing too: the main deals, budget, compare, verdict, and used-guide routes now publish cleaner route-level metadata with canonical paths and richer Open Graph/Twitter detail instead of leaning only on the root metadata defaults
- those same high-intent website routes now also publish JSON-LD structured data, so the acquisition layer is more explicit to search engines at the schema level, not just through titles and descriptions
- the phone-detail route now uses that same stronger acquisition treatment too: it publishes cleaner route-level metadata, canonical pathing, and product plus breadcrumb structured data instead of relying on its older one-off metadata block
- phone detail is now a stronger conversion surface too: it derives a shortlist of likely alternatives from the live catalog and exposes direct compare-next paths into plausible head-to-head pages instead of only routing users back out through the generic compare entry
- the website `Analyze` result flow is now tighter too: the strongest alternative becomes a dedicated showdown path, the result surface pushes more directly into compare and verdict pages, and alternative cards now expose richer `Still worth it` and `Buy now or wait` exits instead of acting like thin suggestion rows
- `Brands` now has a real dynamic landing route at `/brands/[brand]` instead of an empty placeholder, which improves both build health and acquisition-oriented brand discovery on the web
- old placeholder route debt has now been cleared too: the empty `Brands`, `Results`, and `api/revalidate` files that were silently breaking production validation are now real modules
- production verification is now back in a healthy state: `C:\Users\HP\decide-api` passes `npm run build -- --noEmit`, and `C:\Users\HP\decide-web` now passes `npm run build` end to end
- the website assistant route now behaves more like a focused product flow too: the global website chrome is suppressed on that route so narrow/mobile-width assistant sessions do not stack the outer navbar on top of the internal assistant shell, and the mobile account dropdown anchor in the website navbar is now positioned relative to its trigger instead of drifting from the wider header box
- root website metadata and budget-guide source strings have also been cleaned up, so broken dash and currency encoding no longer leaks into the global metadata layer or the budget route labels
- the website now also has shared reusable helpers for metadata and structured data, which lowers the risk of future acquisition routes drifting into inconsistent search/share output
- the website now also has a shared related-compare helper, which lets live market and featured-phone surfaces derive specific compare links from the actual rendered phones instead of relying only on generic compare-entry routes
- Wave 1 website continuity is now strong enough that the next sensible move is not more micro-polish by default; the next serious wave should shift into catalog fidelity and commerce data quality instead

Current pause rule:

- do not start new mobile feature expansion for this phase until website frontend and backend work are in place
- mobile remains available for critical regressions only while backend and web lead the next wave

## Recommended next wave

With the current website discovery, retention, verdict, compare, brand, deals, and trust continuity now in place, the next serious Decide wave should focus on:

1. variant-aware catalog and pricing truth
2. stronger image coverage and stable image sourcing
3. admin/showcase curation controls so homepage and compare starters stay intentionally mixed
4. deeper price/store normalization for more commercially trustworthy compare and verdict surfaces

Current Wave 2 progress:

- the first catalog-fidelity slice is now live in admin/backend: featured phones support ranked `showcase_priority`, backend featured ordering now respects that ranking, and the web admin phone catalogue exposes inline showcase-priority editing plus initial featured/priority setup on phone creation
- this means discovery surfaces can now be curated intentionally from the source instead of relying only on a blunt featured boolean and later front-end cleanup
- the next catalog-fidelity slice is now in code too: Decide has a real `phone_variants` migration path, prices are being shifted toward variant-bound rows, scraper/sync logic now preserves variant signals from listing names, phone detail can show tracked variants, and the admin price-management surface can now see which RAM/storage combination each saved price belongs to
- this slice still needs one runtime database step before it is fully live against the local database: apply `C:\Users\HP\decide-api\src\db\migrations\010_create_phone_variants_and_variant_prices.sql` and restart the API
- the next alert-fidelity slice now adds one more runtime database step too: apply `C:\Users\HP\decide-api\src\db\migrations\011_add_variant_bound_alerts.sql` and restart the API again so alerts can store and enforce tracked-configuration scope
- phone-detail price history is now wired for that richer variant truth too: the market API accepts `variant_id`, returns tracked variant options plus the selected variant, and the website detail page now lets users switch the chart between tracked configurations instead of silently mixing multiple variants together in one history line
- the next catalog-fidelity slice is now in code too: image coverage is no longer managed as a blind placeholder-only problem. Backend now exposes a real image-health audit plus a direct localize action for remote images, and the web admin phones image tab now shows which phones are localized, remote-only, fallback, missing-local-file, or missing so image stability can be managed intentionally
- the next catalog-fidelity slice is now in code too: store/price normalization now uses current store offers instead of historical bargain rows on public catalogue surfaces. Backend price selection now resolves the latest row per store+variant first, then picks the best current offer per store, and the shared web price module now labels that truth as `best current` while using the actually freshest tracked check for price freshness
- the next catalog-fidelity slice is now in code too: Wave 2 finally has an integrated operational control surface. Backend now exposes a catalog-health endpoint for showcase ranking, current-price coverage/freshness, variant-binding gaps, and image attention, and the web admin phones page now opens on a `Quality` tab that brings those attention lanes together in one actionable dashboard
- the first public-facing slice of the next wave is now in code too: phone detail now treats the selected tracked variant as the active buyer configuration, not just a chart filter. The main price block follows that chosen variant, variant switching now lives inside the price area, the lower list now only shows other tracked variants, and the alert baseline follows the selected configuration price too
- the next public-facing slice of that same wave is now in code too: compare now selects a focused tracked configuration per phone instead of drifting back to a flattened phone-level price story. Compare cards, the `Lowest Current Price` row, and the `RAM` / `Storage` rows now stay aligned to that same tracked variant, and each side links back to the relevant phone-detail configuration for deeper variant review
- the next retention-facing slice of that same wave is now in code too: watchlist and alerts now carry that focused tracked-configuration truth forward instead of flattening back to phone-wide pricing. Saved and alert cards now surface the active tracked configuration, their current price/freshness context follows that configuration where variant prices exist, compare actions explain which tracked configurations they are starting from, and direct detail links now land on the relevant configuration-aware phone state when Decide knows it
- the next alert-fidelity slice of that same wave is now in code too: variant-aware alert creation now reaches the real website flow. Phone detail, watchlist cards, and alert suggestions all create alerts against the active tracked configuration when Decide has one; active alert cards now show alert-scoped configuration labels plus alert-scoped current price/freshness context; and watchlist protection logic now respects variant scope instead of treating every alert on a model as equivalent
- the next alert follow-through slice of that same wave is now in code too: active alerts now carry their own phone slug, triggered alerts carry `variant_id`, `/alerts` can open the exact tracked configuration even without watchlist context, and triggered alert emails now point into the same tracked-configuration Decide detail state instead of a generic model page
- the next compare follow-through slice of that same wave is now in code too: saved and alerts compare actions now preserve exact tracked-configuration context instead of falling back to slug-only compare jumps. Retention-driven compare URLs now carry `left_variant_id` and `right_variant_id`, the compare service honors those requested tracked configs when valid, and both the canonical compare page and compare builder now keep that configuration context intact as users move between them
- the next discovery/tray compare slice of that same wave is now in code too: the compare tray can now hold tracked-configuration context when Decide actually knows it, phone detail now has a configuration-aware compare-tray button tied to the selected tracked variant, and early discovery compare links now carry inferred variant context when current-price rows support it instead of flattening everything back to model-only compare
- the last assistant/deals compare-context slice of that same wave is now in code too: assistant recommendation results now preserve inferred tracked configuration when the recommendation price rows expose one, and the backend deals radar now carries real variant metadata so deal-card compare links, alert creation, and detail opens can stay configuration-aware instead of reverting to model-only behavior
- the public finalist-loop QA pass is now healthy enough to count as a real checkpoint: localhost checks succeeded on variant-aware phone detail, canonical compare with variant params, deals, and assistant route health, and the one aborted detail fetch did not reproduce under `curl`, so it currently looks like transient dev-server streaming noise instead of a product regression
- the next catalog-operations slice is now in code too: the admin `Quality` tab now has real remediation actions per Wave 2 lane instead of only spotlight lists. Showcase order can be normalized in one pass, missing default variants can be backfilled in batch, remote-only images can be localized in batch, and the pricing lane now exposes a direct `Run price sync` action from the same operator surface
- the next catalog-operations slice has now been tightened around the real live dataset too: the pricing lane now targets the actual missing/stale price attention set instead of defaulting to a broad full sync, image attention now includes fallback-image repopulation in addition to remote-image localization, and the `Quality` tab now has one `Run recommended cleanup` flow that sequences the safe Wave 2 actions in order from one operator button
- the cleanup follow-through has now tightened the remediation truth too: targeted price refresh reports real per-phone outcomes, transport-level scraper failures are treated as sync errors instead of `not_found` invalidations, and 5 Jumia current-price rows were restored after an earlier transport-failure run had wrongly invalidated them
- the current live catalog-health read now shows the real remaining Wave 2 pressure mostly in 106 missing-current-price cases, 4 stale-current-price cases, and 119 fallback-image cases, while featured ranking, active variant rows, variant-bound current offers, and remote-only image coverage are already in a healthy state
- the next catalog-exception slice is now in code too: operators can now explicitly exclude unsupported phones from automated missing/stale price attention and store a note explaining why, while manual image override URL + note controls now give the team a first-class way to rescue stubborn accessory-only image cases instead of rerunning blind scraping forever
- this same slice also tightens the admin truth layer: effective images now prefer manual overrides, image-audit summary counts manual overrides separately, quality remediation skips price-excluded phones, and the admin cleanup banner now distinguishes mixed-result runs from truly clean ones instead of reporting every technical completion as a full success
- the next operator-speed follow-through is now in code too: the catalogue now has dedicated filters for price exceptions and manual overrides, excluded phones can be rejoined to the pricing lane directly from their row, manual image overrides can be cleared directly from their row, quick price exclusions now write an audit note automatically, and the images tab can pin a current remote image into a manual override in one click when the image itself is trustworthy
- the next long-term image-override slice is now in code too: the admin catalogue editor now supports direct local image upload for stubborn phones, the backend stores those files inside the website public image folder and auto-links them back onto the phone as `manual_image_url`, and the preferred operator path is now upload-based instead of hand-copying local paths into admin notes
- the next Wave 2 operator-queue slice is now in code too: the admin quality dashboard now has a backend-driven decision queue for the real post-cleanup backlog, so missing-price, stale-price, image-stability, and showcase-ranking residuals can be worked through explicit recommended actions instead of only passive summaries
- that queue now also collapses to one highest-priority next move per phone, with secondary cleanup lanes held behind it, so operator throughput can move list-by-list instead of showing the same phone in several queue cards at once
- the next admin-clarity follow-through is now in code too: the catalogue filters now reset stale search state when operators switch into lanes like `Price exceptions` or `Manual overrides`, and the page now tells the operator clearly when an active search is still narrowing the current lane instead of silently hiding records
- the next catalogue-plumbing slice is now in code too: the website assistant and browse filters now source active Android brands from backend truth instead of the old hardcoded shortlist, and the browse + brand discovery pages now fetch with a high explicit catalog limit instead of silently capping themselves at the API default `20`
- the recommendation contract under that slice is now widened cleanly too: backend recommendation types, validation, and natural-language brand parsing all share the fuller future-facing brand preference set, so Oppo and Nokia can participate properly now and Vivo can be added later without reopening the schema first
- the first disciplined catalog-authority seed slice is now in too:
  - Vivo has been introduced as a real backend brand with an initial authority-audited seed lane instead of being a missing-brand gap
  - the Xiaomi/Redmi Note 15 family has been corrected toward official 2026 lineup truth, including the missing `Redmi Note 15 Pro` and `Redmi Note 15 Pro+ 5G`
  - Nokia’s weakest placeholder rows have been replaced with official HMD lineup models (`G21`, `G11 Plus`, `G60 5G`) so the catalog is less dependent on Decide-only inventions in that lane
  - the highest-risk same-slug seed duplicates in the legacy OnePlus and Itel tail blocks are now retired so reseeding no longer silently overwrites those earlier canonical rows
  - this is still not the final full brand-by-brand authority pass: more catalog audit work remains, but the base is now cleaner and much safer to continue from

- the next disciplined catalog-authority follow-through slice is now in too:
  - Google's canonical lane now includes official `Pixel 6a`, `Pixel 7`, and `Pixel 7 Pro` rows, and the later legacy Pixel duplicates are retired so the seed no longer carries active duplicate Google slugs
  - OnePlus `Nord CE3` and `Nord CE4 Lite` are now materially closer to official product truth, especially around chipset, charging, 5G, NFC, and hybrid-slot reality
  - itel's biggest official-spec drift has now been corrected on `A70`, `A90`, `P55`, `P55 5G`, `P65`, `Power 70`, `Super 26 Ultra`, and `City 100`, removing several earlier overstatements on camera, charging, battery, and lineup naming
  - one unrelated live duplicate slug (`infinix-note-50x-5g`) was also retired during the integrity pass, and the seed currently reports no active duplicate slugs
- the next disciplined catalog-authority repair sweep is now in too:
  - the Samsung seed tail has been repaired back into a trustworthy canonical state, with the corrupted duplicate-addendum section cleaned up and only the unique `Galaxy S25 Edge` addendum intentionally left active outside the canonical Samsung rows
  - the newly introduced Tecno Spark / Pova authority rows are now complete enough to satisfy the full backend seed contract, using current official product-page data instead of half-filled placeholders that would fail the API build
  - Xiaomi/Redmi and older Google canonical rows also had their remaining market-support / release metadata normalized during the same pass, bringing the full seed back to a green `npm run build` state in `C:\Users\HP\decide-api`
- the next disciplined realme authority sweep is now in too:
  - the backend seed now includes the missing official realme number-series bridge from `12+ 5G` through `14 Pro+ 5G`, which is a meaningful completeness lift in a brand lane that had been thinner than the real market deserved
  - those rows intentionally avoid static seeded prices, so Decide's catalog gets broader without regressing the rule that current local pricing should come from live Jumia/Slot scraping rather than launch-price guessing
- the next disciplined oppo authority sweep is now in too:
  - Oppo's A-series and Reno lanes are now materially closer to official product truth, especially where the old seed had been mixing 4G/5G chipsets, understated NFC support, and non-official naming on the current Reno families
  - the missing base `Oppo Find X8` flagship has also been added, which improves completeness in a premium lane that previously only represented `Find X8 Pro`
  - the remaining serious work is still broader brand completeness plus spec verification across the rest of the catalog, not more micro-polish on this same slice
- the next Apple / Nokia / OnePlus authority follow-through is now in too:
  - Apple's lane now includes the missing `iPhone 16 Plus` and `iPhone 16 Pro`, and several of the newer Apple rows (`iPhone 16e`, `iPhone Air`, `iPhone 17`, `iPhone 17 Pro`, `iPhone 17 Pro Max`, and `iPhone 17e`) are materially closer to official lineup/spec truth instead of carrying older speculative assumptions
  - Nokia's weak lane now has a broader official HMD backbone with `Nokia C31`, `Nokia G11`, and `Nokia X30 5G`, while the existing `G21`, `XR21`, `G11 Plus`, and `G60 5G` rows had stale labels and/or spec drift corrected
  - OnePlus did not need a broad expansion in this slice, but the most speculative live row (`OnePlus 15R`) has now been tightened toward official product truth, especially around the refresh rate and camera system
  - both `C:\Users\HP\decide-api` and `C:\Users\HP\decide-web` are still green on `npm run build` after this pass, so this is another clean checkpoint before the remaining brand sweeps continue
- the next Samsung / Tecno / Infinix authority follow-through is now in too:
  - Samsung's A-series lane is now materially closer to official naming/radio truth: `A25`, `A26`, `A34`, `A35`, `A36`, `A54`, `A55`, and `A56` now reflect the proper 5G identity in the seed, and `Galaxy S24+` no longer understates its display resolution
  - Tecno's weakest speculative rows have been corrected at the source: `Pop 9` now reflects the official low-end 4G product, `Pop 10` no longer mislabels Android 15 as Go Edition, `Camon 50` / `Camon 50 Pro` now reflect the official 4G products much more honestly, and the separate official `Camon 50 Pro 5G` row now exists as its own catalog phone
  - Infinix's clearest seed mismatches are also corrected: `Hot 50` no longer carries the wrong chipset, `Note 30 VIP` now reflects its official 5G / 108MP identity, and `Note 50 Pro+` now carries the proper `5G` naming
  - both `C:\Users\HP\decide-api` and `C:\Users\HP\decide-web` stayed green on `npm run build` after this pass, so this is another clean checkpoint before the remaining catalog-authority sweeps continue
  - this still is not the final Samsung / Tecno / Infinix completeness sweep: a few weaker recent Infinix branches still need a later official-source pass instead of being guessed into the seed
- the next recent-Infinix authority follow-through is now in too:
  - `Hot 50 5G` now exists as its own official Infinix-backed catalog row instead of being flattened into the 4G `Hot 50` story, and the seed reflects the Dimensity 6300 / 48MP / 120Hz / IP54 identity without inventing seeded prices
  - `Note 50S 5G+` has been corrected from the older placeholder truth into the official `5G+` product identity, including 5200mAh battery, NFC, 4K recording, Gorilla Glass 5, and IP64
  - `Note 50 Pro+ 5G` now matches the official premium payload much more closely too, with Dimensity 8350 Ultimate, 100W wired charging, 50W wireless charging, IP64, and the stronger OIS-backed triple-camera story
  - the stale Infinix `missing phones addendum` wording has also been retired, while `Note 50X 5G` remains in the catalog as a live lineup row whose equivalent public payload is still harder to pin down than the other recent Note 50 extensions
- the final seed-completeness authority pass is now in too:
  - Samsung and OnePlus no longer have the most obvious 2022 continuity gaps in Decide's source catalog: `Galaxy A23 5G`, `A53 5G`, the full `S22` family, `Z Flip 4`, `Z Fold 4`, `OnePlus 10 Pro`, `10T`, `Nord 2T 5G`, `Nord CE 2 Lite 5G`, and `Nord 3 5G` are now seeded explicitly
  - Xiaomi/Redmi's source truth is materially healthier too: the seed now includes `Redmi 13C 5G`, `Redmi Note 12 5G`, `Redmi Note 13 5G`, `Redmi Note 14 5G`, `Xiaomi 12T`, `12T Pro`, and `13 Lite`, while the existing plain `Redmi Note 12` / `13` / `14` rows were corrected away from silently carrying 5G-only silicon
  - Oppo, realme, and vivo also now cover their missing mainstream official rows much better, including `Oppo A60`, `Reno11 5G`, `Reno11 F 5G`, `Realme 12 5G`, `12 Pro 5G`, `13 5G`, `13+ 5G`, `vivo V29`, `Y03`, `V40e`, `X100`, and `X100 Pro`
  - the current seed integrity check reports no active duplicate phone slugs, and both the backend and website still pass `npm run build` after the full pass
- the next website-facing store-visibility follow-through is now in too:
  - the real problem turned out to be compact price presentation rather than missing backend store data; the shared website price card now has a richer compact tracked-store summary mode instead of flattening everything back to the single best price
  - browse cards, compare header cards, and compact tracked-variant cards now keep Jumia and Slot visible together when both current prices exist, so Slot truth is no longer mostly hidden on high-traffic frontend surfaces
- the first compare distribution follow-through is now in too:
  - the shared compare result header now supports direct copy-link and native-share actions, so both the canonical compare page and the builder-driven compare result can be distributed without asking the user to manually copy the URL bar
  - the share target now follows the canonical compare URL with tracked variant params when Decide knows them, so distributed compare links reopen the same focused configuration context instead of flattening back to a looser compare state
  - compare landing pages now also publish a dedicated dynamic social-preview card instead of the generic site OG image, so messaging-platform shares can show the actual two-phone matchup, focused variant context, and best-current price cues
  - compare pages now also support a lightweight browser-downloaded SVG snapshot, so the comparison can be exported locally even before the public site is live
- the next public price-trust follow-through is now in too:
  - shared website price surfaces now mark tracked prices as `Fresh`, `Aging`, or `Stale` instead of leaving freshness truth buried in hover-only tooltips
  - this gives phone detail and compare a more honest commerce read: buyers can tell when Decide has checked recently enough to trust the number, and when they should treat it as aging/stale context and confirm before acting
- the next image-operator truth follow-through is now in too:
  - the image-audit lane now distinguishes phones that can retry image recovery from trusted current Jumia/Slot product pages from phones that only have lower-confidence search discovery available
  - the admin `Images` tab also now exposes a direct source-page link when Decide knows the product page behind an image, which makes suspicious-image review much less guessy before operators localize, pin, or override anything
- the seed source is cleaner and safer operationally now too:
  - retired commented duplicate rows have been removed from `seed.ts`, so the catalog source is less noisy to audit
  - `decide-api` now has a `npm run seed:catalog` command that refreshes brands/phones/specs/tags without rewriting current price rows, which is the safe way to surface catalog additions like `vivo` before the legacy seeded-price removal pass

## Docs topology

Cross-product planning and phase-truth docs still live primarily in `C:\Users\HP\dm\docs`, but repo-local doc entry points now also exist in:

- [C:\Users\HP\decide-web\docs](C:\Users\HP\decide-web\docs)
- [C:\Users\HP\decide-api\docs](C:\Users\HP\decide-api\docs)

This means future chats should no longer have to remember that all planning context only lived under the mobile repo. Website and backend repos now have visible local carry-forward docs too, and those local docs should be updated alongside the shared docs whenever repo truth changes.

Latest backend checkpoint:
- the catalog-only seed path is now the safe way to land lineup/spec changes without replaying legacy seed prices
- Vivo is now seeded and live in the DB
- the shared phone-name matcher was fixed so spec chains like `50MP+2MP`, storage fragments like `8GB +ROM 256GB`, and spec tokens like `3D` / `7i` no longer get misclassified as model variants during scraping
- Slot validation now falls back to a strong final URL slug when the page title is bogus, which fixes real cards being rejected for titles from unrelated products
- price sync now supports discovered phone variants more honestly: if a retailer exposes a new RAM/storage combination, Decide can promote that combination into a real `phone_variants` row instead of silently attaching the price to the seeded default variant, and stale same-store rows on superseded sibling variants now get retired
- the scraper also stopped force-mapping a mismatched single stored variant, which was the root cause of cases like Slot `itel s26 ultra` showing a 128GB URL under a 256GB tracked label
- `/admin/sync` now uses that same variant-aware path for single-phone retries, so manual admin resyncs no longer behave differently from the real sync job when a new variant row needs to be discovered first
- the image lane now reuses trusted current product URLs too: if a phone already has a valid live Jumia/Slot URL in `prices`, the image scraper tries that exact product page first instead of re-searching from scratch and risking accessory noise
- admin price management now separates live tracked-store rows from legacy/untracked leftovers, and operators can delete a phone's legacy price rows in one pass instead of confusing old seeded stores like `konga` with the current Jumia/Slot truth
- the main admin quality backlog now also surfaces those same legacy valid non-tracked rows, so cleanup of old seeded stores like `konga` can happen from the operator queue itself instead of staying hidden in a separate sync-only screen
- inactive brands now behave more like true catalog suppressions too: once a brand is turned off, backend discovery/recommendation reads, deals radar, tracked price sync targets, and active watchlist/alert reads all stop treating it as a live public lane
- the old frontend-only Nokia suppression is no longer needed once brand deactivation became backend truth; frontend brand visibility now follows admin brand activation again, which means reactivating Nokia later will make it reappear without another code change
- the lineup/spec authority sweep has resumed in concrete slices too: the Xiaomi Note 15 family block was cleaned up so the 4G/5G split is less self-contradictory, the Redmi Note 15 Pro row no longer presents a Helio chipset as a 5G phone, and the current family support runway is recorded more consistently
- the Samsung slice has started getting the same treatment too: `Galaxy A06 5G` was corrected toward Samsung's official 2025 launch profile, and the stale `Galaxy A07` catalog row was refreshed to the current 2026 LTE device instead of carrying an older invented-looking spec profile
- the admin quality backlog now also surfaces active phones that still exist in the live DB but are missing from the current canonical seed source, which finally makes the `seeded` versus active-total mismatch after catalog reseeds explicit instead of confusing
- that new lane is review-first and conservative: operators can inspect those rows in Catalogue or deactivate them one by one, rather than doing a blind bulk delete that might remove intentional manual exceptions

Latest mobile inheritance checkpoint:
- the DM Advisor now consumes the newer web/API agent presentation contract for compare results, including `comparison_subjects` so mobile can show the exact tracked configuration context when the backend provides it
- AI Agent suggested actions are now actionable mobile cards: view phone/check price opens the phone detail, analyze opens Analyze with the phone prefilled, compare opens the Compare tab with both slugs, and generic alternatives fall back to Browse
- Guided Advisor brand selection now loads active Android brands from the live catalog instead of relying only on a frozen local list, with the old list kept strictly as an offline fallback
- Browse brand filters now also load active catalog brands dynamically, so mobile does not need code edits when web/API catalog authority adds or reactivates brands
- mobile browse/detail/compare price surfaces now carry the same trusted-store freshness idea as web: Jumia/Slot tracked prices are labeled separately from marketplace context, and visible freshness states (`Fresh`, `Aging`, `Stale`) tell buyers when to confirm before acting
- mobile Compare now uses real phone names in overall and row-level winner labels instead of raw `a`/`b` wording
- `npm run typecheck` passes in `C:\Users\HP\dm` after the Advisor parity changes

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


