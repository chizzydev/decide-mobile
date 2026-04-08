# Decide Backend Changes for Secure Mobile Support

## Purpose

This document lists the backend changes required before Decide mobile can ship account-linked features as production-safe Android functionality.

It is based on the actual backend and web app code, not assumptions.

Current implementation status:

- The first mobile-auth groundwork chunk is now in place in `decide-api`:
  - dedicated `/api/v1/mobile-auth` routes
  - bearer-token middleware
  - `login`, `register`, `refresh`, `logout`, and `me` endpoints
- The next backend-auth migration chunk is also now in place:
  - authenticated saved routes under `/api/v1/saved/me`
  - authenticated account routes under `/api/v1/auth/me/*`
  - authenticated review ownership routes under `/api/v1/reviews/me`
  - authenticated alert management routes under `/api/v1/alerts/me`
- The alert system is now moving to an account-owned policy:
  - alerts bind to `price_alerts.user_id`
  - free users are capped at `3` active alerts
  - free users can create up to `5` alerts per rolling 24 hours
  - alert creation has a `60` second per-user cooldown
- Google identity hardening is now also in place at the application layer:
  - Google sign-in is verified against backend token checks
  - Google delete-account flows require a fresh verified Google token
  - a `google_sub` database migration is now required to stop binding Google identity by email alone
- Structured audit logging is now in place for high-risk backend actions:
  - mobile auth register/login/google/refresh/logout outcomes
  - password changes
  - account deletion attempts and success
  - alert creation/deletion outcomes
  - review deletion outcomes
- Persistent audit-event storage is now also part of the backend plan:
  - audit events are written to `audit_events`
  - migration `008_create_audit_events.sql` is required before production rollout
- Suspicious-auth monitoring and response rules are now also in place:
  - repeated failed login attempts can trigger temporary email/IP sign-in blocks
  - repeated invalid refresh attempts can trigger temporary network-level refresh blocks
  - suspicious Google identity failures can trigger temporary Google auth blocks by network
  - these decisions are driven from persisted audit-event signals instead of ad hoc in-memory counters
  - password-reset requests and reset-link abuse now follow the same monitoring model, including request throttling, reset-attempt lockouts, and audit visibility
- Mobile auth tokens are now moving to session-bound access control:
  - new access tokens include the backing mobile session id
  - authenticated routes can reject revoked sessions immediately
  - self-service session management now exists under `/api/v1/mobile-auth/sessions`
- The admin surface is now also hardened at the backend boundary:
  - `/api/v1/admin/*` now requires authenticated admin identity
  - review moderation actions now run through the admin surface instead of public aliases
  - internal audit review now exists under `/api/v1/admin/audit-events`
  - suspicious-auth activity now has a dedicated admin overview for failed sign-ins, lockouts, refresh abuse, and Google identity failures
- The old self-scoped compatibility aliases have now been retired after web and mobile clients finished migrating to `/me` routes.

## Current public-safe backend support

These flows are already good enough for early mobile phases:

- phone browsing
- phone detail
- brands
- compare
- analyze
- guided recommendation flow
- AI agent
- public reviews read
- authenticated alert creation

## Current auth-linked backend status

### 1. Mobile token auth contract is live

Current status:

- `POST /api/v1/mobile-auth/login`
- `POST /api/v1/mobile-auth/register`
- `POST /api/v1/mobile-auth/google`
- `POST /api/v1/mobile-auth/refresh`
- `POST /api/v1/mobile-auth/logout`
- `GET /api/v1/mobile-auth/me`

The backend now issues mobile access and refresh tokens and supports secure session refresh and logout.

### 2. Account ownership is now server-derived

Current status:

- authenticated account management lives under `/api/v1/auth/me/*`
- saved-phone ownership lives under `/api/v1/saved/me`
- authenticated review ownership lives under `/api/v1/reviews/me`
- authenticated alert management lives under `/api/v1/alerts/me`

The old self-scoped compatibility aliases have been retired.

### 3. Account-owned alerts are live

Current status:

- alerts are now bound to `price_alerts.user_id`
- authenticated alert creation, listing, and deletion now use `/api/v1/alerts/me`
- free-tier alert caps and write throttling are enforced in the backend

### 4. Google mobile auth exchange is live

Current status:

- mobile can exchange a verified Google `id_token` through `/api/v1/mobile-auth/google`
- Google identity is now bound by `google_sub`, not email alone, once the account has been linked
- Google delete-account reauth requires a fresh verified Google token

### 5. Session security is live

Current status:

- access tokens are session-bound
- revoked sessions can be rejected immediately on authenticated routes
- self-service session management exists under `/api/v1/mobile-auth/sessions`

### 6. Abuse monitoring and auditability are live

Current status:

- audit events are persisted in `audit_events`
- suspicious auth signals can trigger temporary lockouts
- password reset flows now follow the same monitoring discipline
- admin security review now exists under `/api/v1/admin/audit-events`
- password reset email is only sent for `credentials` accounts; Google-only accounts are intentionally ignored behind the same generic success response
- password reset links should use a dedicated reset target instead of assuming `FRONTEND_URL` is email-safe in every environment; local mobile QA should send Gmail to the backend handoff page at `http://127.0.0.1:3001/reset-password?token=...` via `adb reverse`, which then opens `decide://reset-password?...`

## Required backend additions

### A. Token-based mobile auth contract

Add a mobile auth contract that supports:

- short-lived access token
- refresh token
- token refresh endpoint
- logout / revoke flow
- `me` endpoint

Recommended endpoints:

- `POST /api/v1/mobile-auth/login`
- `POST /api/v1/mobile-auth/register`
- `POST /api/v1/mobile-auth/refresh`
- `POST /api/v1/mobile-auth/logout`
- `GET /api/v1/mobile-auth/me`
- `POST /api/v1/mobile-auth/google`

The final path naming can vary, but the contract must exist.

### B. Authentication middleware

Add backend auth middleware that:

- reads bearer tokens
- validates the authenticated user
- attaches identity to `req.user`

Then update mobile-protected routes to use server-derived identity instead of `user_id` from the client.

### C. Authenticated saved-phone routes

Replace current patterns with:

- `GET /api/v1/saved`
- `POST /api/v1/saved`
- `DELETE /api/v1/saved/:phoneId`

using authenticated identity from token context.

### D. Authenticated account routes

Refactor:

- `PATCH /api/v1/auth/profile`
- `POST /api/v1/auth/change-password`
- `DELETE /api/v1/auth/account`

so they operate on the authenticated user from middleware, not request body `user_id`.

### E. Authenticated user-review routes

Refactor user-owned review actions so:

- create review uses authenticated user from token
- delete review validates ownership from authenticated user
- fetch my reviews uses authenticated identity or a dedicated `/me/reviews` style route

### F. Authenticated alert management

This is now in place:

- authenticated alert list
- authenticated alert delete
- authenticated alert create bound to the authenticated account email

Public alert creation by arbitrary email is no longer the direction for Decide.

## Recommended secure route direction

These are not mandatory exact paths, but they reflect the right separation:

### Public routes

- phones
- brands
- compare
- analyze
- recommend
- agent
- public reviews read
- public alert create / email lookup if you want to preserve it

### Authenticated mobile routes

- `/me`
- `/me/saved`
- `/me/reviews`
- `/me/alerts`
- `/me/profile`
- `/me/change-password`
- `/me/account`

This keeps ownership logic much cleaner than passing explicit user ids around.

## Token and session expectations

The backend mobile auth layer should support:

- access token expiration
- refresh token rotation or a deliberate refresh-token policy
- secure logout behavior
- revocation or invalidation path
- clear error responses for expired or invalid sessions

## What mobile can build before these changes

The mobile app can safely proceed with:

- assistant
- AI agent
- browse
- phone detail
- compare
- analyze
- brands
- public reviews display
- public alert creation

## What mobile should not mark as production-ready until these changes exist

- saved sync
- account management
- authenticated alerts management
- user review management
- secure long-lived mobile login

## Delivery priority

### Backend Phase A

- mobile login/register/token issue
- bearer auth middleware
- `me` endpoint

### Backend Phase B

- saved routes migrated to authenticated identity
- account routes migrated to authenticated identity
- review ownership routes migrated to authenticated identity

### Backend Phase C

- authenticated alerts management
- Google mobile auth exchange refinement

## Final backend conclusion

The current backend is already strong enough to power most public Decide mobile experiences.

What is missing is not the recommendation engine.
What is missing is the secure mobile account contract.

That means we should keep building the public-core mobile product now, while planning backend auth changes in parallel before Phase 3 mobile features.
