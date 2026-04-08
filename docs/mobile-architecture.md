# Decide Mobile Architecture

## Purpose

This document defines the production React Native architecture for the Decide Android app.

It is derived from:

- the audited Decide web app
- the web-to-mobile parity map
- current Expo and Android standards

It is not a generic Expo starter architecture.

Current implementation status:

- Phase 1 is currently frozen as stable.
- See `docs/phase-status.md` for the live freeze boundary, pulled-forward parity work, and the current shell/account access truth.
- The next major product wave is backend plus website first; new mobile feature expansion is paused until that phase establishes stable source-of-truth behavior.

## Product source of truth

The source of truth for the mobile app is the existing app-facing web product in `decide-web`.

The most important source files are:

- `src/components/assistant/AssistantShell.tsx`
- `src/components/assistant/ResultsPanel.tsx`
- `src/components/assistant/AgentPanel.tsx`
- `src/components/analyzer/AnalyzerPanel.tsx`
- `src/components/phone/PhoneCard.tsx`
- `src/components/phone/PhoneFilters.tsx`
- `src/components/layout/MobileNav.tsx`
- `src/components/layout/CompareTray.tsx`
- `src/app/(app)/phones/page.tsx`
- `src/app/(app)/phones/[slug]/page.tsx`
- `src/app/(app)/compare/page.tsx`
- `src/app/(app)/brands/page.tsx`
- `src/app/(app)/saved/page.tsx`
- `src/app/(app)/alerts/page.tsx`
- `src/app/(app)/account/page.tsx`
- `src/lib/api.ts`

## Architecture goals

- preserve the real Decide product structure
- rebuild it faithfully in React Native, not Next.js
- adapt only where native UX requires it
- keep the app scalable, testable, and production-safe
- isolate backend-gated features instead of faking completion

## Core stack

- Expo SDK 55
- Expo Router
- React Native
- TypeScript in strict mode
- TanStack Query for server state
- Zustand for lightweight client workflow state
- Expo SecureStore for native secret storage only

## Route architecture

The app route tree should mirror the actual Decide app, not the current generic scaffold.

### Canonical route tree

```text
app/
  _layout.tsx
  +not-found.tsx

  (auth)/
    _layout.tsx
    login.tsx
    register.tsx
    forgot-password.tsx
    reset-password.tsx

  (app)/
    _layout.tsx

    (tabs)/
      _layout.tsx
      assistant.tsx
      phones.tsx
      analyze.tsx
      compare.tsx

    phones/
      [slug].tsx

    brands/
      index.tsx
      [brand].tsx

    saved.tsx
    alerts.tsx
    account.tsx
```

### Why this is the correct shell

This route structure preserves the current web mobile navigation truth:

- primary destinations:
  - Assistant
  - Browse
  - Analyze
  - Compare
- secondary destinations:
  - Phone detail
  - Brands
  - Saved
  - Alerts
  - Account

This means the current scaffold should be reshaped.

## What stays from the current scaffold

- Expo Router
- React Query
- Zustand
- environment/config split
- API client idea
- providers layer
- native-safe storage abstraction approach

## What changes from the current scaffold

- remove the generic `/ai` top-level route in favor of `/assistant`
- remove the current tab IA based on:
  - home
  - browse
  - saved
  - alerts
  - account
- replace it with the web-source-of-truth app shell:
  - assistant
  - phones
  - analyze
  - compare
- move `saved`, `alerts`, and `account` out of primary bottom tabs
- rename `/phone/[slug]` to `/phones/[slug]` for parity

## Feature module architecture

The codebase should be organized by stable feature boundaries, not by random screens.

```text
src/
  api/
    client/
    endpoints/
    mappers/

  config/
  constants/
  providers/

  features/
    assistant/
      api/
      components/
      hooks/
      state/
      types/

    agent/
      api/
      components/
      hooks/
      types/

    phones/
      api/
      components/
      hooks/
      types/

    compare/
      components/
      hooks/
      state/
      types/

    analyze/
      api/
      components/
      hooks/
      state/
      types/

    brands/
      api/
      components/

    alerts/
      api/
      components/
      hooks/

    auth/
      api/
      components/
      hooks/
      state/

    account/
      api/
      components/
      hooks/

    reviews/
      api/
      components/
      hooks/

  shared/
    components/
      layout/
      feedback/
      display/
      forms/
      navigation/
    hooks/
    types/
    utils/
```

## Screen mapping

### 1. Assistant

Web source:

- `AssistantShell.tsx`
- `AgentPanel.tsx`
- guided step components
- `ResultsPanel.tsx`

Mobile architecture:

- one `assistant` route
- one shared screen shell
- two submodes inside the same route:
  - guided
  - AI agent
- guided flow should preserve:
  - step order
  - iOS brand-step skip
  - state persistence while moving back and forth
  - step indicator
  - “Start over”
  - results rendering
- AI mode should preserve:
  - free-form prompt
  - ambiguous candidate resolution
  - rich presentation rendering

### 2. Browse

Web source:

- `phones/page.tsx`
- `PhoneFilters.tsx`
- `PhoneGrid.tsx`
- `PhoneCard.tsx`

Mobile architecture:

- one browse screen using a search bar plus filter controls
- filters should become native controls:
  - inline chips
  - select controls
  - bottom sheet for extended filters if needed
- browse grid may become:
  - 2-column card grid on wider phones
  - 1-column layout on smaller widths

### 3. Phone detail

Web source:

- `phones/[slug]/page.tsx`
- `PriceAlertButton.tsx`
- `ReviewList.tsx`

Mobile architecture:

- hero section
- risk warning block
- main price block
- Decide scores block
- full spec sections
- price alert action
- reviews section

### 4. Compare

Web source:

- `compare/page.tsx`
- `CompareTray.tsx`

Mobile architecture:

- compare tray remains global app state
- compare screen preserves:
  - both selected phones
  - score comparison
  - price comparison
  - specs comparison
- native adaptation:
  - do not force the web 2-column table on small screens
  - use stacked comparison sections or horizontally paged comparison cards

### 5. Analyze

Web source:

- `AnalyzerPanel.tsx`

Mobile architecture:

- phone search and selection
- budget presets plus custom input
- usage-type selector
- analyze action
- verdict card
- dealbreaker card
- alternatives section

### 6. Brands

Web source:

- `brands/page.tsx`

Mobile architecture:

- simple brand catalog screen
- tap-through to filtered browse

### 7. Saved, alerts, account

These are now live secondary destinations in the mobile product architecture.

Working rule:

- keep them out of the primary bottom tabs
- keep them reachable from shell-level account access
- keep them tied to the secure mobile auth contract and authenticated `/me` routes

## Shared component system

The shared native UI should be built from Decide’s real recurring patterns.

### Required shared components

- `AppScreen`
- `AppHeader`
- `BottomNav`
- `CompareTray`
- `SectionHeader`
- `PhoneCard`
- `PriceBlock`
- `AvailabilityRiskBadge`
- `LocalSupportNote`
- `ScoreBar`
- `ScoreBarGroup`
- `PreferencePill`
- `RecommendationCard`
- `AlternativeRow`
- `ExplainabilityAccordion`
- `ErrorState`
- `EmptyState`
- `LoadingState`
- `SearchField`
- `PrimaryButton`
- `SecondaryButton`
- `GhostButton`
- `Tag`
- `ModalSheet`

### Component rule

If a visual or interaction pattern appears across multiple web flows, it should become a reusable native component before duplication starts.

## State boundaries

### React Query

Use React Query for:

- phone lists
- phone detail
- brand lists
- compare payloads
- assistant recommendations
- AI agent responses
- analyze results
- alerts fetch/create/delete
- auth mutations
- reviews fetch/create/delete

### Zustand

Use Zustand for:

- guided assistant flow state
- compare tray state
- auth session snapshot
- small cross-screen UI state only

Do not use Zustand as a generic replacement for server state.

## API layer design

The API layer should stay explicit and typed.

### Structure

```text
src/api/
  client/
    http.ts
    errors.ts
    auth.ts
  endpoints/
    phones.ts
    brands.ts
    recommend.ts
    analyze.ts
    compare.ts
    agent.ts
    alerts.ts
    auth.ts
    saved.ts
    reviews.ts
  mappers/
    phones.ts
    recommendations.ts
    agent.ts
```

### Rules

- one central HTTP client
- typed endpoint wrappers
- transport types separated from UI-facing mapped types where useful
- no screen should construct raw fetch URLs
- no feature should access `process.env` directly outside config

## Auth and security architecture

### Public-safe now

These can be built without waiting for secure mobile auth:

- browse
- phone detail
- compare
- analyze
- guided assistant
- AI agent
- unauthenticated alert creation
- public reviews display

### Blocked for full production parity

Admin-specific and broader platform work still remain outside the current native parity target:

- admin surfaces
- broader automation and test coverage
- release hardening beyond the current Android-first QA path

### Mobile auth rules

- no client-supplied `user_id` for authenticated actions
- no insecure token storage
- SecureStore on native only
- web fallback only for development preview
- token refresh design must remain part of the live mobile auth contract

## Navigation architecture

### App shell

- Expo Router route groups
- `(auth)` stack for auth screens
- `(app)` shell for main product
- `(tabs)` for the four primary destinations only

### Global navigation behaviors

- phone detail opens as a normal routed screen
- compare tray is globally mounted inside app shell
- shell-level account access should expose `Account`, `Saved`, and `Alerts` without turning them into bottom tabs
- Advisor should remain the mobile entry hub, and future non-tab features should first be evaluated as Advisor-home modules before changing the bottom nav
- auth redirect decisions happen in route guards or screen wrappers, not ad hoc in every component

## Testing strategy

Before production release, the architecture should support:

- unit tests for pure utilities and mappers
- component tests for critical UI states
- hook tests for feature hooks
- API client tests
- end-to-end tests for Phase 1 critical flows

The architecture must not make testing an afterthought.

## Performance and release rules

- avoid unnecessary global state
- paginate or limit heavy lists
- keep card rendering predictable
- separate expensive presentation blocks into focused components
- design for flaky network conditions
- always provide loading, empty, and error states
- target Google Play API requirements from day one
- keep permission surface minimal

## Phase architecture

### Phase 1

Must produce a usable core Decide app:

- app shell
- bottom nav aligned to web source of truth
- assistant guided flow
- AI agent
- browse
- phone detail
- compare tray and compare screen
- analyze

### Phase 2

Extended real product capability after the shell baseline:

- brands
- save-button guest UX
- alert flow
- reviews display and submission
- account-linked parity once secure auth landed

### Phase 3

Release hardening beyond the current live feature surface:

- broader automated coverage
- Android release validation
- production polish and operational QA

## Final architecture decision

The Android app will not be built as a generic tabbed mobile shell.

It will be rebuilt as a faithful React Native version of the Decide app experience, with:

- assistant as a first-class route
- parity with the web app’s real product hierarchy
- reusable native components based on actual web patterns
- phased delivery around real product readiness and Android release quality

This is the architecture that should govern all future mobile implementation work.
