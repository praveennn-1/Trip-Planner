# Phase 1 Walkthrough: Scaffolding, Docker, CI & Config

## Built
- Monorepo workspaces (`shared`, `server`, `client`) configured in `package.json`, `tsconfig.base.json`, `eslint.config.mjs`, `playwright.config.ts`, `.env.example`, `docker-compose.yml`, and `.github/workflows/ci.yml`.
- `@bharatyatra/shared`: India-only coordinate bounds (`68.0–97.5°E`, `6.5–37.5°N`), Haversine distance, ray-casting point-in-polygon, Jaro-Winkler fuzzy matching, and Zod schemas.
- `@bharatyatra/server`: Express + TypeScript ESM API with Helmet, CORS allow-list, Pino logging, Zod env validation, MongoDB (`mongodb-memory-server` test/dev fallback), Redis + in-memory fallback, Meilisearch client, `/api/v1/health`, and `/api/v1/config`.
- `@bharatyatra/client`: Next.js 15 App Router + TypeScript + Tailwind CSS + shadcn/ui `Button` + TanStack Query + `next-intl` (`en`, `ta`, `hi`) + Dockerfile.

## How to Run
```bash
npm install
npm run build --workspace=shared
USE_IN_MEMORY_DB=true AI_PROVIDER=mock npm run dev
```

## Verified
- `npm run typecheck`: passed across `shared`, `server`, `client`.
- `npm run lint`: passed with 0 errors.
- `npm test`: `shared` (3/3 Vitest), `server` (2/2 Jest + Supertest), `client` (1/1 Vitest).
- `npm run build`: `shared`, `server`, and Next.js `client` production builds succeeded.

## Known Gaps
- Docker daemon is not running locally on this host, so `docker compose up` was not executed locally (Dockerfiles and `docker-compose.yml` are validated structurally and wired into CI).
