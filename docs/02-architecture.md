# System Architecture & Architectural Decision Records (ADRs)

## 1. High-Level System Architecture

```mermaid
flowchart TB
    subgraph Client["Frontend SPA (React 18 + Vite + TypeScript)"]
        UI["Pages & Design System (Tailwind + shadcn/ui)"]
        State["Zustand (UI/Undo) + TanStack Query (Server Cache)"]
        Map["Leaflet Interactive Map + @dnd-kit Itinerary"]
        PWA["Service Worker + Offline Trip Cache"]
    end

    subgraph Server["Backend API (Node.js 20 + Express + TypeScript ESM)"]
        MW["Helmet + CORS + CSRF + Rate Limiter + Pino"]
        Routes["REST + SSE Controllers (/api/v1/*)"]
        Auth["Auth Service (JWT + Refresh Cookie + Google OAuth)"]
        Places["Places Service (Nominatim + Overpass / Pluggable)"]
        AI["AI Orchestrator (Gemini / Pluggable + Grounding + Verifier)"]
        Enrich["Enrichers (Open-Meteo, ExchangeRate, Wikimedia/Unsplash)"]
        Export["Export Service (PDFKit + ICS + Maps URLs)"]
    end

    subgraph Data["Data & Cache Layer"]
        Mongo[("MongoDB Atlas / Mongoose")]
        Redis[("Redis (Upstash / Docker)")]
    end

    subgraph External["External Providers"]
        Gemini["Google Gemini API"]
        OSM["OSM Nominatim & Overpass"]
        Meteo["Open-Meteo & ExchangeRate API"]
        Media["Wikimedia Commons / Unsplash"]
        Sentry["Sentry Error Monitoring"]
    end

    UI --> State
    UI --> Map
    UI --> PWA
    Client -->|"HTTPS / JSON / SSE"| MW
    MW --> Routes
    Routes --> Auth
    Routes --> Places
    Routes --> AI
    Routes --> Enrich
    Routes --> Export

    Auth --> Mongo
    Auth --> Redis
    Places --> Redis
    Places --> Mongo
    Places --> OSM
    AI --> Redis
    AI --> Mongo
    AI --> Gemini
    Enrich --> Redis
    Enrich --> Meteo
    Enrich --> Media
    Server --> Sentry
    Client --> Sentry
```

---

## 2. Grounded Trip Generation Pipeline

```mermaid
sequenceDiagram
    actor User
    participant Client as React SPA (SSE)
    participant API as Express Controller
    participant Redis as Redis Cache & Guards
    participant Places as Places Service (OSM)
    participant AI as AI Provider (Gemini)
    participant Verifier as Grounding & Budget Verifier
    participant Enrich as Weather/FX/Image Enrichers
    participant DB as MongoDB

    User->>Client: Submit Planner Form
    Client->>API: POST /api/v1/trips/generate (SSE)
    API->>API: Zod Validate Request
    API->>Redis: Check User Daily Cap & Global Cost Guard
    API->>Redis: Check 24h Normalized Cache Key
    alt Cache Hit
        Redis-->>API: Cached Grounded Trip
        API-->>Client: SSE Progress (100%) + Trip Payload
    else Cache Miss
        API-->>Client: SSE "Fetching verified destinations & places..."
        API->>Places: Fetch Candidate POIs & Restaurants (with Redis cache)
        Places-->>API: Verified Candidate Pool (IDs, coords, hours, tags)
        API-->>Client: SSE "Crafting route-optimized itinerary..."
        API->>AI: Grounded Prompt (ONLY Candidate IDs allowed)
        AI-->>API: Structured JSON Itinerary
        API->>API: Zod Validate JSON
        opt Invalid JSON
            API->>AI: Retry once with Zod error context
        end
        API->>Verifier: Verify Candidate IDs, <=10h/day, No Duplicates, Budget, Diet
        Verifier-->>API: Verified & Corrected Itinerary + Cost Totals
        API-->>Client: SSE "Enriching weather, currency & photos..."
        API->>Enrich: Parallel fetch Open-Meteo, FX, Wikimedia/Unsplash
        Enrich-->>API: Enriched Metadata
        API->>DB: Save Trip + GenerationLog (tokens, latency, cost)
        API->>Redis: Cache Result (24h TTL) & Increment Cost Counters
        API-->>Client: SSE Complete Event + Saved Trip
    end
```

---

## 3. Architectural Decision Records (ADRs)

### ADR-001: Grounded Candidate-Only AI Pipeline (`services/ai`)
- **Context:** LLMs frequently hallucinate attraction names, addresses, coordinates, or closed restaurants.
- **Decision:** Introduce a strict `AIProvider` interface (`GeminiProvider` default, `MockAIProvider` for offline/CI evals, future OpenAI/Anthropic pluggable via `AI_PROVIDER`). Before calling the LLM, `PlacesService` queries verified POIs and restaurants and assigns stable `candidateId`s. The prompt restricts the model to selecting only from supplied `candidateId`s, followed by deterministic server-side Zod validation, candidate-ID cross-checking, and budget/time verification.
- **Consequences:** 0% ungrounded place names; deterministic fallback/repair if an LLM emits an unknown ID; easy model swapping without touching routes.

### ADR-002: Places Provider Abstraction with Multi-Layer Caching (`services/places`)
- **Context:** OpenStreetMap Nominatim (1 req/sec policy) and Overpass API have strict fair-use rate limits.
- **Decision:** Implement `PlacesProvider` (`OsmPlacesProvider` default; `GooglePlacesProvider` and `FoursquarePlacesProvider` pluggable via `PLACES_PROVIDER`). All autocomplete and POI queries pass through a Redis cache (24h–7d TTL) backed by MongoDB `places_cache` fallback, plus outbound token-bucket throttling and `User-Agent` identification per OSM usage policy.
- **Consequences:** Respects third-party rate limits, speeds up repeat destination queries to `<50ms`, and supports deterministic test fixtures.

### ADR-003: JWT Access + `httpOnly` Refresh Cookies + Double-Submit CSRF
- **Context:** Storing long-lived tokens in `localStorage` exposes accounts to XSS; cookies alone introduce CSRF risk.
- **Decision:** Short-lived JWT access tokens (`15m`) kept in memory on the client; rotating opaque/JWT refresh tokens stored in `httpOnly`, `SameSite=Lax`, `Secure` (prod) cookies with MongoDB token family revocation; plus double-submit CSRF token validation on state-changing cookie-authenticated endpoints (`/auth/refresh`, `/auth/logout`).
- **Consequences:** Strong OWASP session security and clean horizontal scaling.

### ADR-004: Server-Side PDF Generation with PDFKit
- **Context:** Exporting branded multi-page itineraries requires reliability and low memory footprint in containerized Node deployments (Render/Railway/Docker).
- **Decision:** Use `PDFKit` to render clean, vector-sharp, navy-accented branded trip PDFs directly in memory/stream without launching Chromium (~400MB RAM overhead of Puppeteer). Pair with a dedicated print CSS view (`@media print`) in the client for browser print-to-PDF.
- **Consequences:** Sub-second PDF generation, minimal Docker image size, zero headless browser crashes in production.

### ADR-005: Configurable Whitelabel Branding & Feature Flags
- **Context:** Client demos and future white-label deployments require changing the product name (`TripCraft`) and toggling features without code edits.
- **Decision:** Centralize brand name, tagline, contact email, and affiliate partner prefixes in env config exposed via `/api/v1/config` and `VITE_APP_*` defaults, supplemented by MongoDB `feature_flags` manageable in the Admin Dashboard.
- **Consequences:** Instant rebranding and zero-downtime feature toggling.
