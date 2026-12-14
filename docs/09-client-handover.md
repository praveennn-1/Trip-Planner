# BharatYatra — Client Handover & Operations Guide

## 1. Product Overview
**BharatYatra** (configurable via `APP_NAME` / `NEXT_PUBLIC_APP_NAME`) is an India-only domestic tourism platform spanning all **28 States & 8 UTs**, **801 districts**, a three-tier Place Key Notes database, an interactive Street + Satellite Map of India (`MapLibre GL`), OSRM-routed itineraries, a grounded AI trip generator, transparent INR Cost Engine, PDF/ICS/Google Maps exports, multilingual UI (`en`, `ta`, `hi`), Workbox PWA support, and an Admin/Editor governance console.

## 2. Demo Credentials (Seeded Dev / In-Memory Mode)
| Role | Email | Password | Landing Route |
|---|---|---|---|
| **Traveler** | `traveler@bharatyatra.example` | `Traveler123!` | `/account` |
| **Editor** | `editor@bharatyatra.example` | `Editor123!` | `/admin` |
| **Admin** | `admin@bharatyatra.example` | `Admin123!` | `/admin` |

> **Security Action Before Production:** Change or remove all demo accounts, rotate `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (minimum 32-char random hex), and set `COOKIE_SECURE=true`.

## 3. Verification & Evaluation Commands
```bash
# Typecheck across shared, server, and client
npm run typecheck

# ESLint check
npm run lint

# Shared + Server Jest (in-memory Mongo) + Client Vitest suites
npm test

# 10-State DB-grounded AI hallucination & schema evaluation
npm run eval --workspace=server

# Production build (shared + server + Next.js client)
npm run build

# End-to-End Chrome suite (with API + Next.js servers running)
npx playwright test --reporter=list
```

## 4. Admin & Editorial Workflows (`/admin`)
- **Analytics & AI Costs:** Live place/user/trip counts, coverage across Waves 1–5, token consumption, and AI USD spend tracking.
- **Place CRUD & Verify:** Create places, edit fields, approve `pending_review`, or promote records to `tier1_hero`.
- **Import Jobs:** Trigger or inspect statewide Overpass/OSM ingestion jobs (`IN-<STATE>`).
- **Duplicate Merge:** Resolve nearby Haversine + name-similar candidate pairs.
- **Error Reports:** Review crowdsourced fee/timing corrections and resolve/reject reports.
- **Waves 1–5 Queue:** Promote regional Tier 2/3 places to `tier1_hero` in rollout order.
- **Rate Tables:** Inspect or adjust INR per-night/per-day rates across `metro`, `tier2`, `tier3`, `rural` and seasons (`peak`, `shoulder`, `off`, `festival_surge`, `monsoon`).
- **Curated Builder:** Publish ready-to-clone circuits for states and themes.
- **Moderation:** Approve/reject user reviews/photos and flag/unflag shared trips.
- **Feature Flags:** Toggle runtime flags (`aiPlanner`, `satelliteMap`, `communityReviews`, `whatsappShare`) and AI provider (`mock` / `gemini`).

## 5. Known Boundaries & External Dependencies
- Street tiles stream from `tile.openstreetmap.org` and Satellite tiles from `server.arcgisonline.com` (`World_Imagery`); ensure CSP/allowlists permit both origins in production deployments.
- Production PDF export uses headless Chromium via Puppeteer (configure `PUPPETEER_EXECUTABLE_PATH` when running in slim Linux containers; falls back to an offline valid PDF-1.4 binary when `NODE_ENV=test` or Chrome is unavailable).
- Review Survey of India / GeoJSON boundary attribution notice before commercial public launch.
