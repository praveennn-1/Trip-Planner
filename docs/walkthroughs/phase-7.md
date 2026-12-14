# Phase 7 Walkthrough: Public Site (SSR/ISR, Search, Filters, MapLibre GL)

## Built
- `server/src/models/Festival.ts`, `routes/festivals.ts`, `services/weatherService.ts`, `seeds/bootstrapDev.ts`: Festival & Long-Weekend calendar, Open-Meteo 5-day forecast endpoint (`GET /api/v1/places/:slug/weather`), and automatic dev bootstrap seeding all 36 states/UTs, 801 districts, 2,470 places, 60 cost rate rows, festivals, and demo accounts.
- `client/src/components/map/IndiaMapLibre.tsx`: MapLibre GL interactive map with GeoJSON clustering, viewport-based bounding-box loading (`/api/v1/places/viewport`), tier-colored markers, and India bounds lock.
- `client/src/components/places/PlaceKeyNotesCard.tsx`: Progressive Place Key Notes card displaying multilingual names, verification tier badges, explicit `"Unverified"` markers, source/license provenance, Compare toggle, and `"Report an error"` modal.
- SSR/ISR Next.js App Router pages (`revalidate = 3600`):
  - `/[locale]` (Search + Map Home with type/tier/wave/accessibility filters)
  - `/[locale]/states` (All 28 States & 8 UTs grouped by Curation Waves 1–5 + boundary legal-review notice)
  - `/[locale]/states/[slug]` & `/[locale]/states/[slug]/[districtSlug]` (JSON-LD `TouristDestination`, canonical URLs, districts & places)
  - `/[locale]/places/[slug]` (JSON-LD `TouristAttraction`, Place Key Notes, Open-Meteo weather, MapLibre mini-map)
  - `/[locale]/compare` & `/[locale]/festivals`

## How to Run
```bash
USE_IN_MEMORY_DB=true AI_PROVIDER=mock npm run dev
```

## Verified
- `npm run typecheck`, `npm run lint`, `npm test`, and `npm run build` (Next.js production build) all succeeded with 0 errors.

## Known Gaps
- Browser visual verification across `360px`, `768px`, and `1280px` runs in Phase 11 Playwright E2E after Phases 8–10 complete the interactive planner, accounts, and admin UI.
