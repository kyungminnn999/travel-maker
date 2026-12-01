# Real travel photos · 2026-12-02

User request: replace artificial-looking photo data with real photography, referencing Instagram travel snapshots. Keep the Figma layout and backend/AI code unchanged.

Small asset change: replace all36 quiz categories and the shared itinerary fallbacks with locally served, licensed, actually photographed WebP images. Favor everyday light, people using spaces, ordinary streets and food over staged advertisements. Preserve quiz option keys, user photos, server-provided photos and existing saved trips.

Approach chosen by the implementer within the explicit request: use Unsplash free-photo pages with photographer/source/license records, never generate replacement images. Instagram's public travel tag redirects to an account continuation screen; do not copy account-only posts. Direct Instagram reposts would not provide the reusable local assets needed here. Remote hotlinks would be less reliable; local assets are the chosen delivery method.

One shared photo source resolver upgrades old saved /assets/quiz-*.png URLs at render time. Existing server URLs and uploaded data URLs retain priority. Generic place fallbacks are reference photos and must be identified as such on the detail image. No storage schema migration, new dependency, backend/AI edit, commit, push or deployment.
