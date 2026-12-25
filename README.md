# GoIndia — Plan India Smarter
## https://goindiaa.vercel.app/

GoIndia is an India domestic travel discovery and itinerary planning platform covering **all 28 states and 8 union territories** (~800 districts) with interactive MapLibre GL maps, place visual guides, nearest rail/airport distances, elevation and permit guidance, and INR trip budgeting.

## Tech Stack
- **Frontend:** Next.js 15 (App Router), React 18, TypeScript, Tailwind CSS, TanStack Query, Zustand, React Hook Form + Zod, MapLibre GL, `@dnd-kit`, `next-intl` (English)
- **Backend:** Node.js 20+, Express, TypeScript (ESM), Mongoose, Zod, Pino, Puppeteer PDF/ICS export
- **Geo & Weather:** OpenStreetMap, Wikidata/Wikipedia, Open-Meteo, OSRM / OpenRouteService

## Local Development
```bash
npm install
npm run build --workspace=shared
USE_IN_MEMORY_DB=true AI_PROVIDER=mock npm run dev
```
Open `http://localhost:3000` (API runs on `http://localhost:4000`).

## Deploying the Frontend to Vercel
This repository is an npm workspaces monorepo (`shared`, `server`, `client`).

1. Import the repository in **Vercel** and keep **Root Directory** as `.` (repo root) — [vercel.json](./vercel.json) is preconfigured to build `@bharatyatra/shared` first and then `client`.
   *(If you set Root Directory to `client`, `client/package.json` also includes a `prebuild` script that compiles `shared` first.)*
2. Add environment variables in **Vercel Project Settings -> Environment Variables**:
   - `NEXT_PUBLIC_API_BASE_URL` — Public HTTPS URL of your deployed Express API (`https://<your-api-domain>/api/v1`)
   - `INTERNAL_API_BASE_URL` — Server-side API URL (usually same as `NEXT_PUBLIC_API_BASE_URL`)
   - `NEXT_PUBLIC_SITE_URL` — Your Vercel production URL (`https://<your-app>.vercel.app`)
3. Deploy! Deploy `server/` separately (e.g. Render, Railway, Fly.io, or Docker) and point `NEXT_PUBLIC_API_BASE_URL` to it.
