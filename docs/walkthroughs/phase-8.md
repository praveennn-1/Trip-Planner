# Phase 8 Walkthrough: DB-Grounded AI Trip Planner, OSRM Routing & Split Map Workspace

## What Was Built
- **DB-Grounded AI Trip Generator (`POST /api/v1/trips/generate`):** Validates input with Zod, selects candidate places strictly from MongoDB `PlaceModel` within the requested state/district (respecting wheelchair accessibility and active status), filters out any non-DB IDs, builds route legs via OSRM/Haversine (`computeRouteLeg`), computes full INR estimates via `estimateTripCost`, and records latency/token usage in `GenerationLogModel`.
- **Interactive Split-View Workspace (`client/src/components/trips/SplitItineraryWorkspace.tsx`):**
  - Left pane: Day-by-day cards with `@dnd-kit` drag-and-drop stop reordering (`POST /api/v1/trips/:id/reorder`) that automatically recalculates OSRM travel distance/time and INR activity/transport estimates.
  - Right pane: `IndiaMapLibre` showing trip pins and route polylines with **Street** (OSM) and **Satellite** (Esri World Imagery) layer switching.
  - Diff-Confirmed AI Chat Edits (`POST /api/v1/trips/:id/chat-edit` preview -> `Confirm & Apply`): Shows added/removed stops and INR delta before applying changes.
- **Curated Trips & From My City (`/trips`, `/trips/[slug]`, `/from-my-city`):** Seeded state/UT circuits ready to clone and distance-bucketed weekend/3-day/5-day escapes from Indian cities.

## Verification
- Server Jest suite (`trip` tests) and 10-state `npm run eval --workspace=server` (`passed=10/10`, `totalStops=81`, `hallucinated=0`).
- Playwright E2E verified end-to-end itinerary generation, Satellite map toggle, and AI chat `"Make day 2 cheaper"` diff preview + confirmation.
