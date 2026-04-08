# Decide Alert Policy

## Goal

Protect Decide's email reputation and make price alerts premium-worthy from the start.

Alerts are one of Decide's strongest product features. They should feel useful, intentional, and hard to abuse.

## Launch policy

### 1. Alerts are account-only

- Decide alerts now belong to authenticated user accounts.
- Alert creation, listing, and deletion all require a signed-in Decide identity.
- We no longer treat raw email entry as enough to manage alerts.

This reduces inbox abuse and makes monetization cleaner later.

### 2. Free-tier active cap

Every user starts on the free alert plan:

- `3` active alerts max

If the cap is reached, the user must remove an alert before creating another.

### 3. Abuse throttling

Free users are also limited by creation velocity:

- `5` alert creations per rolling 24 hours
- `60` seconds minimum gap between alert creations
- route-level alert write limiter on top of account rules

This protects:

- Resend free-tier quotas
- recipient inboxes
- Decide's sender reputation

### 4. Duplicate prevention

Users cannot create multiple active alerts for the same:

- phone
- target price
- store scope

This prevents spammy double-submits and keeps the product clean.

### 5. Premium-ready direction

The backend now resolves alert entitlements through a dedicated entitlement layer.

Current default:

- `free`

Prepared future tier:

- `premium`

This means monetization later can raise limits without rewriting core alert logic.

Likely premium upgrades later:

- higher active alert cap
- higher daily creation cap
- shorter cooldown between alert creations
- richer alert experiences

## Backend implementation notes

Current backend direction:

- alert ownership stored on `price_alerts.user_id`
- email kept as delivery destination
- alerts managed through authenticated `/api/v1/alerts/me` routes
- legacy alert paths retained only as authenticated compatibility aliases

Required migration before full use:

- `decide-api/src/db/migrations/006_account_owned_alerts.sql`

## Product rationale

This policy is intentionally stricter than "enter any email and we'll notify you."

That older model is easier to abuse, harder to monetize, and riskier for sender reputation.

Account-owned alerts give Decide:

- cleaner security
- better abuse resistance
- lower email-risk exposure
- a better premium foundation
