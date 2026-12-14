# Phase 3 Walkthrough: Geography Backbone

## Built
- `server/src/models/StateUt.ts` & `District.ts`: Mongoose schemas with `2dsphere` indexes on `centroid` and `boundary`, editable district lifecycle (`active | merged | split_archived`, `replacedByDistrictIds`), `cityTier`, `curationWave`, and `boundaryProvenance` with `legalReviewStatus: "pending_review"`.
- `server/src/scripts/buildGeoDataset.ts` & `server/src/data/india-{states,districts}.json`: Real dataset built from Wikidata SPARQL (`CC0-1.0`) and geoBoundaries/DataMeet India ADM1/ADM2 (`CC-BY-2.5-IN`) covering **28 states, 8 union territories (36 total), and 801 active districts** with English, Tamil, and Hindi labels.
- `server/src/services/geoService.ts` & `routes/geo.ts`: Idempotent `seedIndiaGeography()`, `resolveIndiaPoint()` (`$geoIntersects` + India bounds check), dynamic state/district counts (never hardcoded), editor/admin district CRUD, and admin boundary legal-review endpoint.

## How to Run
```bash
USE_IN_MEMORY_DB=true npm run seed:geo
npm test --workspace=server
```

## Verified
- `server/src/__tests__/geo.test.ts`: Verified 28 states + 8 UTs = 36, >= 780 active districts (801 seeded), `legalReviewStatus: "pending_review"` flag present, Chennai `[80.2707, 13.0827]` resolves to `TN`, Kyoto `[135.7681, 35.0116]` is rejected, and editor district creation/split updates work with audit logs.

## Known Gaps
- Boundary dataset (`geoBoundaries / DataMeet India`) is explicitly flagged `legalReviewStatus: "pending_review"` and must be verified/replaced with an approved Survey of India official boundary dataset before public launch.
