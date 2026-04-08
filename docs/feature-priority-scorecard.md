# Decide Feature Priority Scorecard

## Purpose

This scorecard ranks the next Decide feature families by product value, delivery order, and first implementation target.

Legend:

- Acquisition: ability to attract new traffic or discoverability
- Retention: ability to drive repeat use
- Monetization: direct ad, affiliate, or premium potential
- Complexity: rough delivery complexity relative to the current stack

## Priority table

| Rank | Feature | Acquisition | Retention | Monetization | Complexity | First target | Wave | Decision | Why this order |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Price Intelligence Engine | High | High | High | Medium | Backend + Web | Wave 1 | Approved now | Strongest reuse of existing data and strongest repeat-traffic plus monetization fit. |
| 2 | Purchase Verdict Engine | High | Medium | High | Medium | Backend + Web | Wave 1 | Approved now | Still Worth It and Buy Now or Wait are high-intent verdict surfaces with strong affiliate value. |
| 3 | Indexable Comparison Landing Pages | High | Medium | High | Medium | Backend + Web | Wave 1 | Approved now | Reuses the existing compare product with strong SEO and sharing upside. |
| 4 | Watchlist + Smart Alerts | Medium | High | Medium | Medium | Backend + Web, then Mobile | Wave 2 | Approved now | Strongest retention play once the traffic layer is live. |
| 5 | Used Phone Trust Layer | High | Medium | Medium | Medium | Backend + Web | Wave 2 | Approved now | Strong Nigeria-specific trust wedge if kept practical and guide-led. |
| 6 | Longevity, Support, and Resale Signals | Medium | Medium | Medium | Medium | Backend + Web | Wave 2 | Approved now | Best used first as supporting intelligence rather than separate hero products. |
| 7 | Role-based landing pages | Medium | Medium | Medium | Medium | Backend + Web | Wave 3 | Deferred | Useful later, but weaker than the approved Wave 1 and Wave 2 core. |
| 8 | Resale Value Tracker | Medium | Medium | Medium | High | Backend + Web | Wave 3 | Deferred | Worth revisiting after stronger price-history and used-market data maturity. |
| 9 | Decision-relevant phone news | Medium | Low | Medium | High | Web | Wave 3 | Deferred | Churn-heavy and easy to dilute focus. |
| 10 | Telecom intelligence platform | High | High | High | High | Separate business line | Not in phase | Rejected for now | Too adjacent, too operationally different, and too distracting from Decide's best moat. |

## Recommended order

### Wave 1

1. Price Intelligence Engine
2. Purchase Verdict Engine
3. Indexable Comparison Landing Pages

### Wave 2

1. Watchlist + Smart Alerts
2. Used Phone Trust Layer
3. Longevity, Support, and Resale Signals

### Wave 3

1. role-based landing pages
2. deeper resale tooling
3. selective support and repair expansions
4. any further feature that still beats the final-execution-guide business standard

## Explicitly not in the current execution guide

- telecom plan comparison platform
- scam database
- IMEI verification as a primary feature bet
- upcoming launch tracker as a core phase driver
- corporate procurement tooling

## Surface strategy

### Backend plus website first

Use first for:

- market truth
- acquisition
- search visibility
- shareable pages
- monetization surfaces

### Mobile later

Use after website truth exists for:

- watchlist
- alerts
- repeat-use deal checking
- quick verdict utilities

## Design and UX implications

### Website mobile

- should mirror the stronger mobile app interaction patterns where that increases clarity
- should avoid wrap-heavy layouts and cramped action rows
- should keep important verdict, deal, and CTA content high in the viewport

### Website desktop

- should improve hierarchy, reading rhythm, and visual seriousness
- should not rely on stretched single-column mobile-like layouts
- should create stronger sections for verdicts, trends, price movement, and trust signals

## Decision rule for future ideas

When a new idea appears, rank it using these questions:

1. Does it strengthen acquisition?
2. Does it strengthen retention?
3. Does it create monetization opportunity without reducing trust?
4. Can the backend truth be reused across web and mobile later?
5. Should it live on web first, mobile later, or both at once?

If those answers are unclear, the feature is not ready to outrank the current Wave 1 plan.
