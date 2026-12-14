# Phase 10 Walkthrough: Admin & Editor Governance Console

## What Was Built
Implemented the 10-queue governance API (`server/src/routes/dataPlatform.ts`) and UI (`client/src/app/[locale]/admin/page.tsx`):
1. **Analytics & AI Costs:** Live totals for places (`2,470`), users, trips, open reports, pending reviews, Waves 1–5 coverage counts, AI tokens, USD cost monitor, and generation logs.
2. **Place CRUD & Verify:** Search/create places and verify `pending_review` or promote directly to `tier1_hero`.
3. **Import Jobs:** Trigger/inspect statewide Overpass/OSM ingestion jobs (`IN-<STATE>`).
4. **Duplicate Merge:** Review proximity + similarity candidates and merge duplicates into canonical records.
5. **Error Reports:** Triage user-submitted corrections to entry fees, hours, and coordinates.
6. **Waves 1–5 Queue:** Filter regional backlogs by wave (`1` South, `2` West, `3` North+Central, `4` East+Northeast, `5` Himalayan UTs+Islands) and promote verified entries to `tier1_hero`.
7. **Rate Tables:** View and edit INR cost matrices across city tiers, seasons, and travel styles.
8. **Curated Builder:** Create and publish new official multi-stop itineraries (`POST /api/v1/admin/curated-trips`).
9. **Moderation:** Approve/reject pending community reviews/photos (`PATCH /api/v1/admin/reviews/:id`) and flag/unflag shared trips (`PATCH /api/v1/admin/trips/:id/moderate`).
10. **Feature Flags:** Update `SystemSettingsModel` runtime flags (`aiPlanner`, `satelliteMap`, `communityReviews`, `whatsappShare`) and switch `aiProvider` (`mock` / `gemini`).

## Verification
- Verified via `server/src/__tests__/phase9And10.test.ts` and Playwright live login (`admin@bharatyatra.example`) -> `/admin`.
