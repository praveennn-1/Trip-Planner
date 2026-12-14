# Phase 6 Walkthrough: INR Cost Engine & Rate-Table Admin

## Built
- `server/src/models/CostRateTable.ts`: MongoDB rate matrix keyed by `cityTier` (`metro | tier2 | tier3 | rural`) × `season` (`peak | shoulder | off | festival_surge | monsoon`) × `travelStyle` (`budget | mid | premium`), storing `source`, `lastUpdated`, intercity rates, and group sharing rules.
- `server/src/services/costEngineService.ts` & `seeds/seedRates.ts`: Seeds all 60 rate rows into MongoDB; computes deterministic `Stay + Food + Intercity + Local + Entry + Activities + 10% Buffer` LOW–HIGH INR ranges, per-person & per-day totals, confidence level (`high | medium | low`), explicit assumptions list, booking deep links, and `"Fit My Budget"` optimizer.
- `server/src/routes/cost.ts`: `POST /api/v1/cost/estimate`, `POST /api/v1/cost/optimize`, `GET /api/v1/cost/rates`, and admin-only `PATCH /api/v1/cost/rates/:id` with audit logging.

## How to Run
```bash
USE_IN_MEMORY_DB=true npm run seed:rates
npm test --workspace=server
```

## Verified
- `server/src/__tests__/costEngine.test.ts`: Verified 60 rate rows seeded, exact 10% buffer math, group room/cab sharing, unverified entry fee fallback assumptions, `"Fit My Budget"` optimizer downgrades, and admin rate-table edits immediately reflected in estimates.

## Known Gaps
- Baseline rate matrix uses initial survey estimates stored in MongoDB (`source` + `lastUpdated`) and should be periodically updated by admins via the Rate-Table Editor.
