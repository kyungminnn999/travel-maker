# Real travel photos implementation plan

> Execute inline using superpowers:executing-plans in the existing isolated feat/main-rebuild workspace.

**Goal:** Replace artificial-looking quiz/itinerary photographs with actual travel photography without altering quiz or server contracts.
**Architecture:** Local WebP library + shared source resolver. Upgrade known old asset URLs during render so existing snapshots benefit without being rewritten.
**Tech Stack:** Existing React/JavaScript/CSS/Vite, no new dependency.
**Spec:** docs/superpowers/specs/2026-12-02-real-photos-design.md

## Global constraints
- Frontend/assets/docs only. Backend/AI read-only. No commit/push.
- Preserve server image URLs, user photos and all36 quiz API option keys.
- Record actual photographer/source/license, exclude premium/generated images.

## Review focus
- Existing stored quiz PNG paths must not continue showing old images.
- Remote image URLs and uploaded data URLs must not be replaced.
- Missing place images must have a real reference fallback, labeled in details.
- Photos must fit the existing mobile grid, with no stretching or blank images.
- Failed live generation is an upstream result and must not be reported as a saved itinerary.

### Task1: Curate and archive actual photos
- [x] Select36 subject-correct free photos; record sources and inspect a contact sheet.
- [x] Download optimized WebP files into gdg-frontend/public/assets/photos.
### Task2: Connect photo library
Files: src/data/travelPhotos.js, src/App.jsx, src/services/itineraryAdapter.js, src/features/main/data/localPlaces.js, src/features/main/model/trip.js, src/features/main/ui.jsx and main.css.
- [x] Reproduce old stored-photo paths and absent server image fallbacks with focused regression tests.
- [x] Add source resolver and wire quiz, normalized/local places and shared Photo component. Keep external/user photos.
- [x] Verify every quiz choice, existing stored demo, main detail and responsive layouts in the browser.
- [x] Run tests/lint/build/diff check and report actual live-write results.
