# Phase 4 Walkthrough: Data Platform

## Built
- `server/src/models/Place.ts`, `ImportJob.ts`, `ErrorReport.ts`, `DuplicateCandidate.ts`: Full 30+ Place Key Notes schema with per-field provenance (`source`, `sourceUrl`, `license`, `fetchedAt`, `lastVerified`), `2dsphere` geo index, `isUnverified` flags on volatile fields, import job tracking, duplicate candidates, and public error reports.
- `server/src/services/robotsGuard.ts`: `robots.txt` & domain allow-list compliance gate.
- `server/src/services/ai/aiProvider.ts`: Server-side AI provider abstraction (`GeminiAIProvider` + `MockAIProvider`) enforcing 2+ source summarization and DB-only candidate selection.
- `server/src/services/importConnectors.ts`, `ingestionService.ts`, `queueService.ts`, `searchService.ts`: OSM Overpass + pluggable Google Places connectors, BullMQ queue + inline fallback, polygon validation, fuzzy+geo deduplication, Meilisearch `places_v1` sync + MongoDB fallback.
- `server/src/routes/places.ts` & `dataPlatform.ts`: Public search/viewport/compare/report-error endpoints and editor/admin CRUD, import jobs, duplicate merge, error-report queue, and Wave 1–5 tier-promotion queue.

## How to Run
```bash
npm test --workspace=server
```

## Verified
- `server/src/__tests__/dataPlatform.test.ts`: Verified polygon quarantine of foreign coordinates (`Eiffel Tower`), fuzzy+geo deduplication (`Brihadeeswarar Temple` + `Sri Brihadisvara Temple`), Tier 2 AI summarization from 2+ sources, `isUnverified` flags on unknown fees/hours, public error reporting, and Wave 1 tier promotion to `tier1_hero`.

## Known Gaps
- Live Meilisearch and Redis/BullMQ workers run in fallback mode when Docker services are stopped locally; full Docker integration runs in CI.
