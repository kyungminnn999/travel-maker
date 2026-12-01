# Firebase live integration implementation plan

> Execute inline using superpowers:executing-plans. Existing isolated feat/main-rebuild and uncommitted changes are preserved.

**Goal:** Recover this service’s public Firebase web configuration and verify real authenticated API integration from the local frontend.

**Architecture:** Recover the exact public web app config from the existing Vercel deployment, save only to ignored local env files. Use localhost (already Firebase-authorized) and an opt-in Vite development proxy to the existing Cloud Run API. Keep the production API URL direct. Authentication stays real Firebase Google sign-in; no admin credentials, forged tokens, or backend/AI changes.

**Tech Stack:** Existing Firebase JS13.4, Vite8, React19; no new dependency.

**Spec:** User request on 2026-12-02: locate Firebase settings in repository/chat and verify actual server integration; frontend only.

## Global constraints
- Read backend/AI sources only. No cloud deployment or product backend configuration changes.
- Do not print tokens, web API keys, private keys, or personal server records into reports.
- Scope live mutations to test data owned by the signed-in account, preserve existing trip/profile values.
- Commit/push is out of scope.

## Review focus
- Firebase allows localhost but not127.0.0.1; use the correct host.
- Backend CORS denies localhost; development proxy must retain real authentication and production URL must stay direct.
- Query screen=trip deliberately opens demo, so live verification uses normal login entry.
- Failed Firebase or backend calls must not be mistaken for successful authenticated verification.
- Read/write tests must not change existing companions’ trips or profile data.

### Task1: Local real-service connection
Files: gdg-frontend/vite.config.js, ignored .env.local/.env.development.local, README.md.
- [x] Locate source: chat row211 backend address, origin/main project ID and deployed frontend exact public web config.
- [x] Record RED: backend returns401 unauthenticated; direct local CORS preflights return403. Firebase authorized domains includes localhost only.
- [x] Add opt-in /backend Vite proxy, preserve production direct API URL; write ignored Firebase settings without printing key values.
- [x] Verify local browser reaches real API401 (not CORS failure), config recognized, Google OAuth uses correct project.

### Task2: Real login and frontend behavior
Files: frontend auth/API files only if a reproduced incompatibility requires it; docs/superpowers/implementation/2026-12-02-live-integration-result.md.
- [x] Use real Google sign-in. Hand off only when a required manual sign-in step is reached.
- [x] Verify real account/profile/trip writes and restoration; execute generation API once and delete the test trip.
- [ ] Verify actual itinerary item/split-block save: blocked because the single authorized generation returned FAILED and no itinerary ID.
- [x] Record exact passed and blocked checks; tests55/lint/build/diff checks passed.

Progress: Real Firebase login, refreshed token audience/provider/expiry, authenticated profile/trip/invitation/place reads, browser session restoration PASS. The user then explicitly approved photo restoration, one temporary trip, one generation request and cleanup. Photo/trip writes and cleanup passed; generation FAILED upstream. No second generation request was made.
