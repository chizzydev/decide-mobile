# Decide Android Standards

This document captures the official platform and framework standards we are using as the baseline for the Decide Android mobile app.

It exists so the project does not drift into:

- generic starter-app architecture
- insecure mobile shortcuts
- outdated Expo patterns
- Play Store submission surprises

## Source of truth

These decisions are grounded in official docs:

- [Expo Router docs](https://docs.expo.dev/router/introduction/)
- [Expo monorepo docs](https://docs.expo.dev/guides/monorepos/)
- [Android security best practices](https://developer.android.com/privacy-and-security/security-best-practices)
- [Google Play target API requirement](https://developer.android.com/google/play/requirements/target-sdk)

## Core decisions for Decide

### 1. Routing foundation

Decide mobile uses **Expo Router** as the routing foundation.

Why:

- file-based routing keeps navigation maintainable
- deep linking support is built in
- typed routes improve safety as the app grows
- it fits Android, iOS, and web previews without inventing custom navigation structure

This is the default routing approach we should build around unless a very strong reason appears.

### 2. Code sharing strategy

Expo officially supports monorepos, and SDK 52+ reduces manual setup.

For Decide, this means:

- shared code is allowed where it adds real value
- we should not force a monorepo too early if it adds complexity without clear payoff
- if we later extract shared frontend packages, Expo supports that path

Current principle:

- share logic, types, formatting, API clients, and design tokens when useful
- do not introduce monorepo complexity unless it clearly improves parity and maintainability

### 3. Security baseline

Decide mobile should follow Android security best practices from day one.

Non-negotiables:

- use HTTPS/TLS for production API traffic
- avoid unnecessary permissions
- prefer platform intents where they reduce permission needs
- keep private data in the most restrictive storage available
- do not expose sensitive app components carelessly
- keep dependencies updated

For Decide specifically:

- no broad permission requests without a real product reason
- no insecure local storage for truly sensitive auth data
- no hardcoded secrets in the client
- no pretending that session handling is secure if the backend contract is not secure

### 4. Play Store compliance baseline

Google Play requirements are time-sensitive and must be treated as release blockers.

Current baseline:

- as of **August 31, 2025**, new apps and app updates submitted to Google Play must target **Android 15 / API level 35 or higher**

For Decide, we should assume:

- target API 35 minimum for release work
- keep Expo/Android config aligned with current Play requirements before any production submission

## Practical standards for Decide mobile

These are the working implementation rules we should follow.

### Architecture

- strict TypeScript
- clean separation of UI, domain, API, and state layers
- reusable components over one-off screen code
- shared product language with the web app
- native adaptation only where mobile UX truly requires it

### Networking

- all backend calls go through a single API layer
- environment-driven base URL
- production traffic must use HTTPS
- graceful handling for loading, empty, error, and retry states

### Auth and session handling

- secure storage only for data that truly needs it
- do not fake secure mobile auth if backend tokens do not exist yet
- identify backend gaps clearly before shipping sensitive account features

### Permissions

- ask for the minimum number of permissions possible
- avoid speculative permissions
- if a feature can be done through an intent or safer system flow, prefer that

### Release readiness

- Android target SDK must stay Play-compliant
- app configuration must stay reproducible and environment-driven
- no production-critical logic hidden in UI files
- code should be testable and maintainable under real shipping pressure

## Decide-specific implications

Because Decide is a trust-based decision product, the mobile app must feel:

- reliable
- explainable
- safe
- deliberate

That means we should prioritize:

- clear recommendation presentation
- honest tradeoff communication
- robust API and error handling
- predictable state management
- release-safe implementation choices over shortcuts

## What we should avoid

- generic “AI app” design patterns that do not match Decide
- insecure auth shortcuts
- excessive permissions
- web-only assumptions leaking into native behavior
- architecture that is fast to demo but fragile in production

## Review rule

Before each major mobile phase, we should re-check:

- Expo docs for any SDK-specific change that affects implementation
- Google Play requirements for any updated submission rule
- Android security guidance if a new feature touches auth, storage, permissions, files, or networking

## Working reminder

This document is our standards baseline, not a one-time note.

When a future implementation idea conflicts with these standards, we should pause and resolve that conflict before coding deeper.
