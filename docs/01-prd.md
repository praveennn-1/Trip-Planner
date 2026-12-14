# Product Requirements Document (PRD): BharatYatra

**Document Version:** 1.0  
**Status:** Approved for Implementation  
**Brand Configuration:** Working name `BharatYatra`, configurable via `APP_NAME` (server) and `NEXT_PUBLIC_APP_NAME` (client), plus `/api/v1/config`.

---

## 1. Product Vision & Scope

**BharatYatra** is an India-only domestic tourism platform covering **all 28 states and 8 union territories** (~800 editable districts) from launch. Zero foreign destinations exist anywhere in the database, search index, routing engine, or AI planner.

### Core Goal
Any Indian traveler can pick any state, district, or place in India and receive:
1. Accurate, source-attributed information with explicit verification status (`Tier 1 Hero`, `Tier 2 Standard`, `Tier 3 Long Tail`, or `"unverified"` where unknown—never fabricated).
2. An interactive vector map (MapLibre GL) with clustering, viewport-based loading, and route visualization.
3. Trip options of every size (**half-day to 30-day**), including curated state circuits, `"Trips from my city"` weekend escapes, and DB-grounded AI itineraries.
4. A transparent, itemized **INR Cost Engine** breakdown covering stay, food, intercity transport, local transport, entry fees, activities/guides, and a 10% buffer—expressed as a realistic **LOW–HIGH range** with confidence level and assumptions.

---

## 2. Coverage Strategy: "Wide First, Deep Where It Matters"

- **National Launch Footprint:** All 28 states, 8 union territories, and ~800 districts live in MongoDB at launch. Districts are modeled as editable data (supporting splits, renames, and boundary updates without code changes).
- **Three-Tier Place Model:**
  - **Tier 1 (Hero):** UNESCO World Heritage sites, top places per district, National Parks & Tiger Reserves, major pilgrimage sites. Human-verified with full Place Key Notes.
  - **Tier 2 (Standard):** ASI-protected monuments, wildlife sanctuaries, beaches, hill stations, waterfalls, museums. Imported from 2+ consistent sources, AI-summarized strictly from those sources, auto-checked.
  - **Tier 3 (Long Tail):** Small and offbeat places from open map data (OSM/Overpass). Automated import, basic info, `"needs verification"` tag.
- **Zero Fabrication Rule:** Never fabricate a place, fee, opening hour, distance, or count. Unknown values render explicitly as `"unverified"`. Counts (districts, monuments, parks) are computed dynamically from the database and never hardcoded.
- **Curation Waves (Depth Progression):**
  1. **Wave 1:** South (Andhra Pradesh, Karnataka, Kerala, Tamil Nadu, Telangana, Puducherry, Lakshadweep)
  2. **Wave 2:** West (Goa, Gujarat, Maharashtra, Rajasthan, Dadra & Nagar Haveli and Daman & Diu)
  3. **Wave 3:** North + Central (Chhattisgarh, Haryana, Himachal Pradesh, Madhya Pradesh, Punjab, Uttar Pradesh, Uttarakhand, Chandigarh, Delhi)
  4. **Wave 4:** East + Northeast (Arunachal Pradesh, Assam, Bihar, Jharkhand, Manipur, Meghalaya, Mizoram, Nagaland, Odisha, Sikkim, Tripura, West Bengal)
  5. **Wave 5:** Himalayan UTs + Islands (Jammu & Kashmir, Ladakh, Andaman & Nicobar Islands)
  *(All 36 states/UTs are live at launch; waves govern editorial promotion from Tier 3 → Tier 2 → Tier 1.)*

---

## 3. Place Key Notes Schema (30+ Fields, Progressive by Tier)

Every place supports per-field provenance (`source`, `sourceUrl`, `license`, `fetchedAt`, `lastVerified`) and renders available fields for its tier:
- **Identity & Geo:** `name`, `localNames` (`ta`, `hi`, regional scripts), `type`, `state`, `district`, `coordinates` (`GeoJSON Point`), `photos` (licensed, attributed).
- **Context & Timing:** `description`, `historySignificance`, `bestSeason`, `bestTimeOfDay`, `openingHours`, `closedDays`, `recommendedDurationMinutes`, `crowdLevelByMonth`.
- **Fees & Booking:** `entryFees` (Indian adult/child, foreign visitor if applicable, camera/video fees, `lastVerified`), `darshanOrTicketBookingLinks`.
- **Etiquette & Special Rules:** `dressCodeAndEtiquette`, `safariSeasonsAndMonsoonClosures` (wildlife), `permits` (Inner Line Permit / Protected Area Permit where applicable), `altitudeAndAcclimatizationNotes`.
- **Access, Safety & Logistics:** `accessibility`, `safetyAndOfficialAdvisories` (with source & date), `nearestRailwayStation` (name + distance), `nearestBusStand` (name + distance), `nearestAirport` (name + distance), `howToReach` (mode, time, cost), `nearbyPlaces`, `nearbyFood` (with `veg` / `jain` / `halal` options), `facilities`, `festivals`, `localTips`.
- **Trust & Governance:** `source`, `verificationTier` (`tier1_hero` | `tier2_standard` | `tier3_long_tail`), `lastVerified`, `"Report an error"` action feeding the admin review queue.

---

## 4. Trips & Grounded AI Planner

- **Curated Ready-Made Trips (Every State & UT):** Half-day, 1-day, weekend (2-day), 3/5/7/10/14/30-day circuits across themes: pilgrimage, road trips, train journeys, wildlife, honeymoon, budget, family, senior, solo.
- **Trips From My City:** Weekend and short-break trips filtered by driving/rail distance from the user's selected home city.
- **DB-Grounded AI Trip Generator:**
  - AI provider abstraction (`GeminiProvider` default, env-swappable, server-side only).
  - **Strict Grounding:** The AI may ONLY select and order `placeId`s that exist in MongoDB for the requested Indian state/district/radius. It never invents places, coordinates, fees, or distances.
  - **Deterministic Routing & Costing:** Inter-stop distances and travel times come from the Routing Engine (OSRM / OpenRouteService); all INR costs come from the Cost Engine—never from the LLM.
  - **Interactive Editing:** Split-view itinerary + MapLibre GL map, `@dnd-kit` drag-and-drop reordering with automatic travel-time recalculation, and AI chat edits (`"make day 2 cheaper"`) showing a structured diff and budget delta requiring explicit user confirmation.

---

## 5. Public, Account & Admin Features

- **Public Experience:** Search + Map home (Meilisearch typo-tolerant multilingual search + MapLibre GL clustering/viewport loading), SSR/ISR pages for every state, district, place, and curated trip, planner wizard, rich filters (`type`, `season`, `budget`, `distance`, `duration`, `theme`, `accessibility`, `diet`), festival & long-weekend planner, side-by-side place comparison, share links & WhatsApp share, Puppeteer PDF + `.ics` + Google Maps route links, offline Workbox PWA, `next-intl` (`en`, `ta`, `hi` at launch; extensible locale architecture).
- **Accounts:** Email/password + Google OAuth (JWT access + `httpOnly` refresh rotation + CSRF), roles (`user`, `editor`, `admin`), saved trips, wishlist, moderated reviews & photos, language & home-city preferences, GDPR JSON export & account deletion.
- **Admin & Editor Console:** Place CRUD with verification workflow, BullMQ import-job dashboard, duplicate merge tool, error-report queue, tier-promotion queue organized by Curation Waves 1–5, INR rate-table editor, curated-trip builder, review/photo moderation, analytics, AI-cost monitor, and feature flags.

---

## 6. Non-Functional Requirements

| Category | Target | Verification |
|---|---|---|
| Performance | Lighthouse `90+`, low-bandwidth friendly payloads, ISR caching | Lighthouse / Playwright timing checks |
| Accessibility | WCAG 2.1 AA, keyboard navigation, Tamil/Devanagari legibility, contrast >= 4.5:1 | Playwright + axe-core audit |
| SEO | SSR/ISR state/district/place/trip pages, JSON-LD (`TouristDestination`, `TouristAttraction`, `TouristTrip`), dynamic sitemaps, canonical URLs | HTML metadata & sitemap verification |
| Security | Helmet, strict CORS allow-list, rate limits, Zod validation, CSRF on cookie auth, server-side secrets | Supertest security suite |
| Observability | Pino structured JSON logs, Sentry error tracking, `/api/v1/health` | Health & log checks |
| Privacy | GDPR data export & cascade account deletion | Integration tests |
