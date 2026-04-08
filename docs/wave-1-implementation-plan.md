# Decide Wave 1 Implementation Plan

## Purpose

This document turns the approved Wave 1 strategy into a strict implementation plan before product coding starts.

Wave 1 covers:

1. Price Intelligence Engine
2. Purchase Verdict Engine
3. Indexable Comparison Landing Pages

## Current audit conclusion

### Backend reality in `C:\Users\HP\decide-api`

Useful existing assets already exist:

- append-only `prices` records already preserve price history
- `priceQueries.findHistoryByPhoneAndStore(...)` already exists in `src/db/queries/priceQueries.ts`
- `phoneQueries.findAll(...)` and `phoneQueries.findBySlug(...)` already power browse and detail
- compare already has a structured service in `src/services/compareService.ts`
- cron infrastructure already exists in `src/jobs/index.ts`

Important implementation decision:

- do **not** start by creating a duplicate `price_history` table
- reuse the existing `prices` ledger as the historical source of truth
- create snapshot and editorial layers only where we need denormalized, page-ready outputs

### Website reality in `C:\Users\HP\decide-web`

Useful existing surfaces already exist:

- browse route in `src/app/(app)/phones/page.tsx`
- phone detail route in `src/app/(app)/phones/[slug]/page.tsx`
- compare route in `src/app/(app)/compare/page.tsx`
- reusable price UI in `src/components/shared/PriceDisplay.tsx`
- reusable card UI in `src/components/phone/PhoneCard.tsx`
- reusable spec rendering in `src/components/phone/PhoneSpecSheet.tsx`

Important implementation decision:

- Wave 1 should land first on existing app-facing routes and adjacent new route families
- do not begin from marketing-only pages
- use the existing website shell and product routes as the first acquisition surfaces

## Wave 1 locked scope

### In scope

- price history and trend APIs
- deals and price-radar APIs
- buy-now-or-wait and still-worth-it backend verdict generation
- phone detail price-history section
- phone detail verdict teaser modules
- dedicated website routes for deals, worth-it, and buy-now-or-wait
- indexable compare landing routes
- design refinement on every touched web surface, including mobile-web and desktop

### Explicitly out of scope

- new mobile feature expansion
- watchlist product work
- smart alert expansion beyond existing alert flows
- IMEI verification
- telecom-plan comparison
- broad news features
- full used-phone tooling beyond what is needed to support verdict signals later

## Recommended build sequence

### Step 1: backend price intelligence foundation

Build the reusable backend truth for:

- price series
- price summaries
- current best deals
- price-drop radar

### Step 2: website price-intelligence surfaces

Land the first visible value on:

- phone detail
- dedicated deals routes

### Step 3: backend purchase verdict foundation

Build the reusable backend truth for:

- buy-now-or-wait
- still-worth-it

### Step 4: website verdict surfaces

Land:

- dedicated verdict pages
- verdict teasers on phone detail

### Step 5: indexable comparison landing pages

Upgrade compare from a purely interactive tool into:

- shareable
- crawlable
- better summarized

## File-by-file implementation plan

## A. Backend

### A1. Price intelligence foundation

#### Create

- `C:\Users\HP\decide-api\src\db\migrations\009_create_market_insights.sql`
  - store denormalized deal and radar snapshots
- `C:\Users\HP\decide-api\src\db\queries\marketInsightQueries.ts`
  - read and write market snapshot rows
- `C:\Users\HP\decide-api\src\services\priceRadarService.ts`
  - derive daily drops, best deals, and price-radar payloads
- `C:\Users\HP\decide-api\src\controllers\marketController.ts`
  - serve public market and deal endpoints
- `C:\Users\HP\decide-api\src\routes\market.ts`
  - expose market routes
- `C:\Users\HP\decide-api\src\types\marketInsight.ts`
  - typed market snapshot and response shapes
- `C:\Users\HP\decide-api\src\validators\marketValidator.ts`
  - query validation for budgets, limits, and filters
- `C:\Users\HP\decide-api\src\jobs\marketInsightRefresh.ts`
  - refresh market snapshots after price sync

#### Update

- `C:\Users\HP\decide-api\src\db\queries\priceQueries.ts`
  - add phone-level history series helpers
  - add summary helpers such as low/high/current change windows
- `C:\Users\HP\decide-api\src\services\phoneService.ts`
  - expose price-history-ready detail payload support where needed
- `C:\Users\HP\decide-api\src\routes\index.ts`
  - mount `/market`
- `C:\Users\HP\decide-api\src\jobs\index.ts`
  - schedule market insight refresh after price sync
- `C:\Users\HP\decide-api\src\types\index.ts`
  - re-export new market types

### A2. Purchase verdict foundation

#### Create

- `C:\Users\HP\decide-api\src\db\migrations\010_create_editorial_snapshots.sql`
  - store reusable page-ready verdict outputs
- `C:\Users\HP\decide-api\src\db\queries\editorialQueries.ts`
  - read and write editorial snapshot rows
- `C:\Users\HP\decide-api\src\services\buyNowWaitService.ts`
  - generate buy-now-or-wait verdicts from price, age, support, and value signals
- `C:\Users\HP\decide-api\src\services\editorialService.ts`
  - orchestrate still-worth-it and other page-ready verdict snapshots
- `C:\Users\HP\decide-api\src\services\phoneLongevityService.ts`
  - produce longevity and support signals for verdict logic
- `C:\Users\HP\decide-api\src\services\resaleValueService.ts`
  - start with lightweight supporting signals only
- `C:\Users\HP\decide-api\src\services\repairSupportService.ts`
  - start with lightweight supporting signals only
- `C:\Users\HP\decide-api\src\controllers\editorialController.ts`
  - public verdict endpoints
- `C:\Users\HP\decide-api\src\routes\editorial.ts`
  - expose editorial routes
- `C:\Users\HP\decide-api\src\types\editorial.ts`
  - verdict payload and snapshot types

#### Update

- `C:\Users\HP\decide-api\src\routes\index.ts`
  - mount `/editorial`
- `C:\Users\HP\decide-api\src\services\phoneService.ts`
  - enrich detail-path support for verdict teasers if needed
- `C:\Users\HP\decide-api\src\types\index.ts`
  - re-export editorial types

### A3. Indexable comparison foundation

#### Update

- `C:\Users\HP\decide-api\src\routes\compare.ts`
  - add cache-friendly GET compare route in addition to POST
- `C:\Users\HP\decide-api\src\controllers\compareController.ts`
  - support slug-based GET compare handler
- `C:\Users\HP\decide-api\src\services\compareService.ts`
  - add richer compare summary output
  - keep the existing Decide-style priority rows
  - do not try to become GSMArena-level raw spec sprawl in Wave 1

## B. Website

### B1. Price intelligence surfaces

#### Create

- `C:\Users\HP\decide-web\src\app\(app)\deals\page.tsx`
  - primary deals and price-radar landing page
- `C:\Users\HP\decide-web\src\app\(app)\deals\today\page.tsx`
  - daily price-drop landing page
- `C:\Users\HP\decide-web\src\components\market\PriceHistoryChart.tsx`
  - phone-detail history module
- `C:\Users\HP\decide-web\src\components\market\DealFeed.tsx`
  - list of deal cards and sections
- `C:\Users\HP\decide-web\src\components\market\DealCard.tsx`
  - reusable deal card for listings and cross-links
- `C:\Users\HP\decide-web\src\components\market\PriceChangeBadge.tsx`
  - small reusable delta badge

#### Update

- `C:\Users\HP\decide-web\src\lib\api.ts`
  - add market API methods
- `C:\Users\HP\decide-web\src\types\index.ts`
  - export new market types
- `C:\Users\HP\decide-web\src\app\(app)\phones\[slug]\page.tsx`
  - add price-history section
  - add deal or trend teaser module
  - refine layout rhythm on mobile and desktop
- `C:\Users\HP\decide-web\src\app\(app)\phones\page.tsx`
  - add stronger route-level entry into deals and budget intelligence if justified
- `C:\Users\HP\decide-web\src\components\phone\PhoneCard.tsx`
  - improve how price movement and best-deal cues surface in cards if the backend can support it
- `C:\Users\HP\decide-web\src\components\shared\PriceDisplay.tsx`
  - support trend or freshness cues where helpful
- `C:\Users\HP\decide-web\src\components\layout\Navbar.tsx`
  - expose a disciplined entry path into the new deals surface if it improves discoverability without bloating the shell

### B2. Purchase verdict surfaces

#### Create

- `C:\Users\HP\decide-web\src\app\(app)\worth-it\[slug]\page.tsx`
  - still-worth-it page
- `C:\Users\HP\decide-web\src\app\(app)\buy-now-or-wait\[slug]\page.tsx`
  - buy-now-or-wait page
- `C:\Users\HP\decide-web\src\components\market\WorthItVerdictCard.tsx`
  - reusable still-worth-it presentation
- `C:\Users\HP\decide-web\src\components\market\BuyNowWaitCard.tsx`
  - reusable buy/wait presentation
- `C:\Users\HP\decide-web\src\components\market\VerdictReasonList.tsx`
  - structured verdict reasons and tradeoffs

#### Update

- `C:\Users\HP\decide-web\src\lib\api.ts`
  - add editorial API methods
- `C:\Users\HP\decide-web\src\app\(app)\phones\[slug]\page.tsx`
  - add still-worth-it and buy/wait teasers above the fold or just below pricing
- `C:\Users\HP\decide-web\src\components\phone\PhoneSpecSheet.tsx`
  - ensure support and longevity-related rows render cleanly where relevant

### B3. Indexable comparison landing pages

#### Create

- `C:\Users\HP\decide-web\src\app\(app)\compare\[leftSlug]\vs\[rightSlug]\page.tsx`
  - canonical indexable compare route
- `C:\Users\HP\decide-web\src\components\market\CompareSummaryCard.tsx`
  - top-of-page winner summary and buyer-fit explanation

#### Update

- `C:\Users\HP\decide-web\src\lib\api.ts`
  - add GET compare method
- `C:\Users\HP\decide-web\src\app\(app)\compare\page.tsx`
  - retain interactive compare entry but direct to canonical route when both slugs are known
- `C:\Users\HP\decide-web\src\components\phone\PhoneSpecSheet.tsx`
  - improve compare readability only where needed

## Design hardening requirements on touched web surfaces

- do not keep the current desktop layouts if they feel too plain or stretched
- improve hierarchy around prices, verdicts, and compare summaries
- keep teal, white, and dark ink as the primary language
- on mobile web, prefer structured section stacks over brittle wrap-heavy blocks
- when a page contains both trust content and commercial links, trust content should visually lead

## Important product decisions for Wave 1

### 1. Variants are real, but not a Wave 1 blocker

Current Decide data still flattens one main RAM and storage pair per phone.

Wave 1 rule:

- do not block price history, deals, verdicts, or compare SEO on full variant modeling
- add clear variant disclaimers where needed
- plan variant modeling later as a dedicated data-shape expansion

### 2. Images matter, but not before Wave 1 truth exists

Wave 1 rule:

- use the current image pipeline as-is
- do not pause the backend and web intelligence work to solve image coverage first
- image coverage can become a focused data-quality chunk afterward

## Exit criteria for Wave 1 planning

Wave 1 planning is complete when:

- backend files are named and sequenced
- website surfaces are named and sequenced
- non-goals are explicit
- coding can start from backend price intelligence with no architecture ambiguity

## Immediate next coding order

1. backend price intelligence foundation
2. website deals and phone-detail history surfaces
3. backend purchase verdict foundation
4. website verdict pages and teasers
5. indexable comparison routes and richer compare summaries
