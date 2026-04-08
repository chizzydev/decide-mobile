# Decide Market Intelligence Architecture

## Purpose

This document defines the backend-first architecture for the next Decide feature phase.

The goal is to create reusable product truth that can drive:

- website acquisition pages
- logged-in website tools
- future mobile retention features

## Current codebase anchors

The backend already has the right high-level structure in `C:\Users\HP\decide-api\src`:

- `controllers`
- `routes`
- `services`
- `db`
- `jobs`
- `validators`
- `types`
- `utils`

The website already has the right surface families in `C:\Users\HP\decide-web\src`:

- `src/app/(app)`
- `src/app/(marketing)`
- `src/components/phone`
- `src/components/layout`
- `src/components/assistant`
- `src/components/analyzer`

## Architecture rules

- Backend owns product truth.
- Website is the first presentation layer for new acquisition-facing features.
- Mobile follows later for retention-focused adaptation.
- Avoid hard-coding "editorial" claims inside frontend components.
- Derived judgments should be generated from stored market inputs and persisted snapshots.
- Public traffic pages should be renderable without depending on live, expensive computation on every request.
- Stay focused on phone purchase intelligence rather than expanding sideways into telecom-plan comparison or other adjacent businesses during this phase.

## Core domain capabilities

### 1. Price history

Needed for:

- Daily Price Drop Radar
- buy-now-or-wait logic
- still-worth-it changes over time
- resale and trend narratives later

Recommended storage fields:

- `phone_id`
- `store`
- `price`
- `currency`
- `store_url`
- `availability`
- `captured_at`
- optional metadata such as `condition`, `seller_type`, or `source`

### 2. Watchlists

Needed for:

- retention
- repeat-use tools
- smart alerts
- personalized deal surfaces later

Watchlists should remain separate from price alerts:

- alerts are threshold-based notification rules
- watchlists are persistent buyer-interest objects

### 3. Market insight snapshots

Needed for:

- Daily Price Drop Radar cards
- best deals under budget
- buy-now-or-wait verdicts
- trend summaries

These should be denormalized records that make website rendering cheap and consistent.

### 4. Editorial snapshots

Needed for:

- Still Worth It pages
- buy-now-or-wait pages
- longevity pages
- resale pages
- used-phone safety pages

These should store stable page-ready outputs, not just transient in-memory calculations.

### 5. Comparison landing data

Needed for:

- shareable comparison URLs
- search-indexable compare pages
- durable side-by-side verdict content

This should be treated as a first-class traffic asset, not just an on-page UI state.

## Recommended backend file families

### Migrations

- `src/db/migrations/009_create_price_history.sql`
- `src/db/migrations/010_create_watchlists.sql`
- `src/db/migrations/011_create_market_insights.sql`
- `src/db/migrations/012_create_phone_editorial_snapshots.sql`

### Query layer

- `src/db/queries/priceHistoryQueries.ts`
- `src/db/queries/watchlistQueries.ts`
- `src/db/queries/marketInsightQueries.ts`
- `src/db/queries/editorialQueries.ts`

### Services

- `src/services/priceRadarService.ts`
- `src/services/buyNowWaitService.ts`
- `src/services/phoneLongevityService.ts`
- `src/services/resaleValueService.ts`
- `src/services/repairSupportService.ts`
- `src/services/watchlistService.ts`
- `src/services/usedPhoneSafetyService.ts`
- `src/services/editorialService.ts`

### Controllers

- `src/controllers/marketController.ts`
- `src/controllers/watchlistController.ts`
- `src/controllers/editorialController.ts`

### Routes

- `src/routes/market.ts`
- `src/routes/watchlist.ts`
- `src/routes/editorial.ts`

### Validators

- `src/validators/watchlistValidator.ts`
- `src/validators/marketValidator.ts`

### Types

- `src/types/marketInsight.ts`
- `src/types/watchlist.ts`
- `src/types/editorial.ts`

### Jobs

- `src/jobs/priceRadarDigest.ts`
- `src/jobs/marketInsightRefresh.ts`
- `src/jobs/watchlistNotifier.ts`

### Existing backend files that will likely need coordinated updates

- `src/routes/index.ts`
- `src/jobs/index.ts`
- `src/services/phoneService.ts`
- `src/db/queries/priceQueries.ts`
- `src/utils/affiliateLinks.ts`

## Recommended API families

### Market

Examples:

- `GET /api/v1/market/deals/today`
- `GET /api/v1/market/deals/under/:budget`
- `GET /api/v1/market/buy-now-or-wait/:slug`
- `GET /api/v1/market/price-radar`

### Editorial

Examples:

- `GET /api/v1/editorial/worth-it/:slug`
- `GET /api/v1/editorial/longevity/:slug`
- `GET /api/v1/editorial/resale/:slug`
- `GET /api/v1/editorial/used/:slug`
- `GET /api/v1/editorial/best-for/:persona`

### Watchlist

Examples:

- `GET /api/v1/watchlist/me`
- `POST /api/v1/watchlist`
- `DELETE /api/v1/watchlist/:id`

### Compare

Examples:

- `GET /api/v1/market/compare/:leftSlug/:rightSlug`
- `GET /api/v1/market/compare-popular`

## Website-first route families

Recommended new website surfaces in `C:\Users\HP\decide-web`:

- `/deals`
- `/deals/today`
- `/deals/under/[budget]`
- `/worth-it/[slug]`
- `/buy-now-or-wait/[slug]`
- `/best-for/[persona]`
- `/used/[slug]`
- `/used/checker`
- `/longevity/[slug]`
- `/resale/[slug]`

## Website design guidance for this phase

The website should not just expose the new data. It should also become visually stronger.

### Mobile web

- borrow the clearer card rhythm and action hierarchy that proved stronger in the native app
- keep the 4-destination product shell clear where app-facing pages are involved
- avoid cramped multi-column actions on narrow widths
- prefer structured sections over wrap-heavy layouts that happen to work by luck

### Desktop web

- improve spacing, content rhythm, and reading hierarchy
- make dense decision content easier to scan
- keep monetization elements subordinate to trust and clarity
- use stronger visual grouping for verdicts, trend data, and deal actions

## Wave 1 implementation order

### Step 1

Create and migrate:

- price history
- market insight snapshots
- editorial snapshots

### Step 2

Implement backend services for:

- Daily Price Drop Radar
- Buy Now or Wait
- Still Worth It snapshots

### Step 3

Expose stable API routes for those three capabilities.

### Step 4

Build website pages and reusable components for:

- deal feed
- worth-it verdict
- buy-or-wait verdict

### Step 5

Refine the touched website layouts on both mobile and desktop before expanding the feature set.

## Mobile follow-on after website truth stabilizes

Only after the website and backend settle:

- `C:\Users\HP\dm\src\features\watchlist`
- `C:\Users\HP\dm\src\features\market`
- `C:\Users\HP\dm\src\features\editorial`

The mobile app should adapt:

- watchlist
- smart alerts
- quick deal radar
- concise buy/wait summaries

The mobile app should not lead on:

- SEO-heavy worth-it pages
- role/persona discovery pages
- broad news surfaces
- deep editorial acquisition pages

## Explicit non-goals for this phase

- full telecom intelligence platform
- crowdsourced scam-reporting database
- hard-claim IMEI verification product without trusted external data inputs

## Guardrails

- Do not let monetization logic rewrite the product truth layer.
- Do not couple website page layout too tightly to raw DB tables.
- Do not push these features into mobile tabs.
- Do not mix watchlists and price alerts into one ambiguous concept.
- Do not treat generated editorial copy as unversioned runtime output.

## Expected outcome

After Wave 1, Decide should have:

- a reusable market-intelligence backend
- acquisition-ready website pages
- monetizable deal and verdict surfaces
- a cleaner path to future mobile adaptation without inventing a second truth layer
