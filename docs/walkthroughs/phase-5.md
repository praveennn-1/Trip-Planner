# Phase 5 Walkthrough: Nationwide Imports & Coverage Report

## Built
- `server/src/scripts/buildPlacesDataset.ts` & `server/src/data/india-places.json`: Real Indian places dataset built from Wikidata SPARQL (`CC0-1.0`), Wikipedia REST summaries (`CC-BY-SA-4.0`), UNESCO World Heritage list, and Protected Areas registry.
- `server/src/services/nationwideImportService.ts` & `seeds/importNationwide.ts`: Polygon-validated, deduplicated importer executing in strict order (`tier3_long_tail` → `tier2_standard` → `tier1_hero`) with `ImportJob` audit records.
- `server/src/services/coverageService.ts` & `GET /api/v1/geo/coverage`: Live dynamic per-state and per-district coverage report (never hardcoded).

## How to Run
```bash
USE_IN_MEMORY_DB=true npm run import:nationwide
```

## Verified
- `npm run import:nationwide` output:
  - `statesAndUtsCovered`: **36 / 36** (all 28 states + 8 UTs)
  - `totalDistricts`: **801** (`districtsWithPlaces`: **509**)
  - `totalPlaces`: **2,470** (`tier1Hero`: **222**, `tier2Standard`: **1,339**, `tier3LongTail`: **909**)
- `server/src/__tests__/nationwideImport.test.ts`: Verified nationwide import and per-state/district coverage API.

## Known Gaps
- 292 rural/newly-split districts currently have 0 places in the initial Wikidata snapshot and are targeted by live OSM Overpass BullMQ import jobs and Curation Waves 1–5.
- Volatile fields (entry fees, opening hours) on automated imports remain explicitly marked `isUnverified: true` until human verification.
