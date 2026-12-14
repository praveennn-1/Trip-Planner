# Phase 0 Walkthrough: Architecture & Specification

## Built
- `docs/01-prd.md`: BharatYatra PRD covering India-only scope (28 states, 8 UTs, ~800 editable districts), "Wide first, deep where it matters" strategy, Curation Waves 1–5, 30+ Place Key Notes, half-day to 30-day trips, DB-grounded AI planner, INR Cost Engine, and non-functional targets.
- `docs/02-schema.md`: MongoDB/Mongoose collections (`states_uts`, `districts`, `places`, `curated_trips`, `trips`, `cost_rate_tables`, `import_jobs`, `error_reports`, `reviews_media`, `festivals_calendar`, `users`, `refresh_tokens`, `generation_logs`, `feature_flags`, `audit_logs`) with `2dsphere` indexes and per-field provenance, plus Meilisearch `places_v1` index and Redis/BullMQ keyspaces.
- `docs/03-data-sources-and-licenses.md`: Data-Source & License Register for all 8 pipelines (official India boundary dataset flagged for legal review, OSM/Overpass/Nominatim ODbL, Wikidata CC0 + Wikipedia/Wikivoyage CC BY-SA, UNESCO & ASI, Protected Areas, `data.gov.in` & permitted tourism boards, editor/community submissions, AI summarization rules).
- `docs/04-tier-definitions.md`: Tier 1 (Hero), Tier 2 (Standard), Tier 3 (Long Tail) definitions, zero-fabrication `"unverified"` rules, and Wave 1–5 promotion workflow.
- `docs/05-cost-engine-design.md`: Transparent INR Cost Engine formula, rate-table dimensions, intercity modes, LOW–HIGH range, confidence scoring, assumptions list, and `"Fit My Budget"` optimizer.
- `docs/06-design-system.md`: Design tokens, multilingual typography (`en`, `ta`, `hi`), shadcn/ui + MapLibre GL + `@dnd-kit` component architecture, and responsive wireframes (`360px`, `768px`, `1280px`).

## How to Review
Read `docs/01-prd.md` through `docs/06-design-system.md`.

## Verified
- All 6 specification documents created and cross-checked against every requirement in the prompt (tech stack, 28 states + 8 UTs, 3 tiers, 5 waves, 8 data pipelines, 30+ Place Key Notes, INR Cost Engine, public/account/admin features, non-functional targets).

## Known Gaps
- Implementation begins in Phase 1 (scaffolding, Docker, CI, config).
- Official India boundary dataset requires legal review sign-off before production launch (explicitly flagged in `docs/03-data-sources-and-licenses.md`).
