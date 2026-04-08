# Decide Traffic And Monetization Roadmap

## Purpose

This document defines the next Decide product phase after Phase 1 mobile stabilization.

It captures the working plan so future chats can continue from the same source of truth without re-deciding the overall direction.

## Current phase decision

- Phase 1 mobile stabilization is good enough to pause new app feature work.
- The next phase is not "mobile feature expansion."
- The next phase is backend plus website first:
  - backend/domain foundation
  - website acquisition and design refinement
  - mobile adaptation only after website truth is stable
- Mobile should only receive critical regressions while this phase is underway.

## Product direction

The next feature set is no longer just core app parity work.

It is primarily about:

- acquisition
- retention
- monetization
- authority
- reusable market intelligence

That means the correct delivery order is:

1. backend/domain first
2. website next
3. mobile after

## Working rules

- Do not code the 10 features as isolated one-off ideas.
- Treat them as one structured product phase.
- Use `C:\Users\HP\decide-web` as the next source of truth for acquisition-facing surfaces.
- Use `C:\Users\HP\decide-api` as the product-truth engine for market, editorial, watchlist, and scoring data.
- Do not add new permanent mobile tabs for these features.
- Do not resume mobile feature expansion until website frontend and backend truth are stable.
- Website mobile layouts should learn from the stronger native app patterns where that improves clarity.
- Website desktop layouts should be refined where responsiveness, hierarchy, and premium feel are weak.

## Final approved feature groups

The current approved shortlist is narrower than the original brainstorm:

1. Price Intelligence Engine
2. Purchase Verdict Engine
3. Indexable Comparison Landing Pages
4. Watchlist + Smart Alerts
5. Used Phone Trust Layer
6. Longevity, Support, and Resale Signals

See `docs/final-execution-guide.md` for the final keep/defer/reject decisions.

## Recommended delivery waves

### Wave 1

Start with the fastest acquisition plus monetization wins:

1. Price Intelligence Engine
2. Purchase Verdict Engine
3. Indexable Comparison Landing Pages

Wave 1 should also include website responsive and presentation cleanup on the routes these features touch.

### Wave 2

Move into repeat-use and authority features:

1. Watchlist + Smart Alerts
2. Used Phone Trust Layer
3. Longevity, Support, and Resale Signals

### Wave 3

Expand only after the earlier waves prove out:

1. role-based landing pages
2. deeper resale intelligence
3. stronger support and repair detail where the data quality is good enough
4. any later expansion that survives the final-execution-guide standard

## Delivery phases

### Phase A: Backend foundation

Build the data and domain layer that can power:

- price history
- best deals today
- buy-now-vs-wait judgments
- worth-it snapshots
- watchlists
- support, longevity, and resale signals
- editorial and traffic pages

### Phase B: Website acquisition phase

Build the first public and logged-in surfaces on the web.

Primary targets:

- `/deals`
- `/deals/today`
- `/worth-it/[slug]`
- `/buy-now-or-wait/[slug]`

Website work in this phase should cover both:

- new product surfaces
- design hardening of mobile and desktop responsiveness

### Phase C: Website monetization hardening

Once Wave 1 content exists, add disciplined monetization behavior:

- affiliate placement rules
- ad-safe content spacing
- trust-preserving CTA hierarchy
- internal linking between deal, worth-it, and phone detail surfaces

### Phase D: Mobile adaptation

Only after the website truth is stable:

- adapt watchlist
- adapt smart deal and buy/wait summaries
- adapt repeat-use tools
- keep mobile focused on retention rather than SEO-style discovery pages

## Website design direction

The web app should not stay frozen just because mobile became stronger.

Current design rule for this phase:

- the website mobile view should mirror the stronger mobile app patterns where they improve clarity, density, hierarchy, and action discoverability
- the website desktop view should be improved where layout rhythm, spacing, responsiveness, or visual seriousness feels weak
- do not force the website to look like a blown-up phone app
- keep web-native strengths on desktop while aligning tone and structure with the stronger app patterns

## Monetization map

### Best ad-first surfaces

- Daily Price Drop Radar
- Still Worth It pages
- Best phones for role/persona pages
- used-phone guides and safety content
- decision-relevant phone news

### Best affiliate-first surfaces

- phone detail
- deal radar cards
- still-worth-it pages
- buy-now-or-wait pages

### Best premium-later surfaces

- unlimited watchlists
- richer smart alerts
- resale dashboards
- used-phone inspection tools
- pro buyer or reseller workflows

## File-path direction

### Backend

Primary implementation area:

- `C:\Users\HP\decide-api`

### Website

Primary implementation area:

- `C:\Users\HP\decide-web`

### Mobile

Paused for new feature work until website truth is ready:

- `C:\Users\HP\dm`

## Carry-forward prompt

Use this prompt when a future chat needs to resume the same phase:

```text
We are starting the next Decide phase after Phase 1 mobile stabilization.

Current live codebases:
- Mobile app: C:\Users\HP\dm
- Backend API: C:\Users\HP\decide-api
- Web app: C:\Users\HP\decide-web

We are no longer focused on core mobile shell debugging. Phase 1 stable baseline is complete enough to pause new app feature work there. The next product phase is traffic, retention, and monetization.

Important product direction:
- Use the web app as the source of truth for acquisition-facing product surfaces.
- Use mobile for retention, alerts, repeat-use tools, and habit features.
- Start backend/domain first, then web, then mobile adaptation.
- Do not approach this as random feature coding. Treat it as a structured new phase.
- Do not touch the app for new feature expansion until the website frontend and backend foundation are in place.

Use these docs as the planning baseline:
- C:\Users\HP\dm\docs\final-execution-guide.md
- C:\Users\HP\dm\docs\traffic-monetization-roadmap.md
- C:\Users\HP\dm\docs\market-intelligence-architecture.md
- C:\Users\HP\dm\docs\feature-priority-scorecard.md

Approved priority set:
1. Price Intelligence Engine
2. Purchase Verdict Engine
3. Indexable Comparison Landing Pages
4. Watchlist + Smart Alerts
5. Used Phone Trust Layer
6. Longevity, Support, and Resale Signals

Deferred or rejected for now:
- full telecom intelligence platform
- IMEI verification as a primary product bet
- scam database
- upcoming launch tracker
- decision-relevant phone news
- corporate procurement tool

Working style:
- before substantial work, send a short progress update
- use industry-standard judgment
- do not improvise architecture
- refine website mobile and desktop design where needed
- explain briefly what files are being added or changed and why

Start by:
1. auditing the current backend shape in C:\Users\HP\decide-api
2. auditing the current website shell and route structure in C:\Users\HP\decide-web
3. designing the backend foundation for Wave 1
4. implementing Wave 1 in the most production-safe order
5. refining website mobile and desktop design on every touched surface
```

## Current recommendation

If only one feature starts first, start with Daily Price Drop Radar.

It has the strongest combination of:

- usefulness
- repeat traffic
- ad inventory
- affiliate opportunities
- cross-link value into phone detail and buy/wait content
