# BharatYatra — India-Only Domestic Tourism Platform

BharatYatra covers **all 28 states and 8 union territories** of India (~800 editable districts) with source-attributed Place Key Notes, MapLibre GL vector maps, DB-grounded AI trip planning, OSRM/ORS routing, and a transparent INR Cost Engine.

## Tech Stack
- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, shadcn/ui, TanStack Query, Zustand, React Hook Form + Zod, MapLibre GL, `@dnd-kit`, `next-intl` (`en`, `ta`, `hi`), Workbox PWA
- **Backend:** Node.js 20, Express, TypeScript (ESM), Mongoose (`2dsphere`), Zod, Pino, Redis + BullMQ, Meilisearch, Puppeteer PDF, Gemini AI (pluggable)
- **Geo & Weather:** OpenStreetMap (Overpass/Nominatim), OSRM / OpenRouteService, Open-Meteo
- **Testing & Ops:** Vitest, Jest + Supertest, Playwright, Docker Compose, GitHub Actions, Sentry

## Quick Start
```bash
npm install
npm run build --workspace=shared
USE_IN_MEMORY_DB=true AI_PROVIDER=mock npm run dev
```
Open `http://localhost:3000` (API on `http://localhost:4000`).

- **Cost Engine:** INR Cost Engine
- **Map:** Interactive Map of India (`Street` OSM + `Satellite` Esri World Imagery)

## Documentation
- [PRD](docs/01-prd.md)
- [Database, Search & Queue Schema](docs/02-schema.md)
- [Data-Source & License Register](docs/03-data-sources-and-licenses.md)
- [Tier Definitions & Curation Waves](docs/04-tier-definitions.md)
- [INR Cost Engine Design](docs/05-cost-engine-design.md)
- [Design System & UX Architecture](docs/06-design-system.md)
- [Deployment Guide](docs/06-deployment-guide.md)
- [Client Handover & Operations Guide](docs/09-client-handover.md)
- [Curation Plan (Waves 1–5)](docs/10-curation-plan-waves-1-5.md)
# Trip-Planner
