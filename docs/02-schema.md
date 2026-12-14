# Database, Search & Queue Schema Specification

## 1. MongoDB Collections (Mongoose + `2dsphere` Geo Indexes)

### 1.1 Provenance Sub-Schema (`FieldProvenance`)
Attached to volatile and sourced fields across `places`, `districts`, and `cost_rate_tables`:
```ts
{
  source: string;          // e.g. "osm_overpass", "wikidata", "asi", "unesco", "editor"
  sourceUrl: string | null;
  license: string;         // e.g. "ODbL-1.0", "CC0-1.0", "CC-BY-SA-4.0", "GODL-India", "Editorial"
  fetchedAt: Date;
  lastVerified: Date | null;
}
```

### 1.2 `states_uts`
- `_id`: ObjectId
- `code`: string (unique, e.g. `"TN"`, `"MH"`, `"LA"`)
- `slug`: string (unique, e.g. `"tamil-nadu"`)
- `name`: `{ en: string, ta?: string, hi?: string }`
- `kind`: `"state" | "union_territory"`
- `curationWave`: `1 | 2 | 3 | 4 | 5`
- `capital`: string
- `region`: `"south" | "west" | "north" | "central" | "east" | "northeast" | "himalayan_ut" | "islands"`
- `centroid`: `{ type: "Point", coordinates: [lng, lat] }` (`2dsphere` index)
- `bbox`: `[minLng, minLat, maxLng, maxLat]`
- `boundary`: GeoJSON `Polygon | MultiPolygon` (`2dsphere` index)
- `boundaryProvenance`: `FieldProvenance` (flagged `legalReviewStatus: "pending_review" | "approved"`)
- `overview`: string
- `bestMonths`: number[]
- `languages`: string[]
- `isActive`: boolean (default `true`)
- `createdAt`, `updatedAt`: Date

### 1.3 `districts` (Editable Data Model)
- `_id`: ObjectId
- `stateId`: ObjectId (ref `states_uts`, indexed)
- `stateCode`: string (indexed)
- `slug`: string (unique per state, compound index `{ stateCode, slug }`)
- `name`: `{ en: string, ta?: string, hi?: string }`
- `lgdCode`: string | null (Local Government Directory code when available)
- `cityTier`: `"metro" | "tier2" | "tier3" | "rural"`
- `headquarters`: string | null
- `centroid`: `{ type: "Point", coordinates: [lng, lat] }` (`2dsphere` index)
- `bbox`: `[minLng, minLat, maxLng, maxLat]`
- `boundary`: GeoJSON `Polygon | MultiPolygon` (`2dsphere` index)
- `boundaryProvenance`: `FieldProvenance`
- `status`: `"active" | "merged" | "split_archived"` (supports district reorganizations)
- `replacedByDistrictIds`: ObjectId[]
- `curationWave`: `1 | 2 | 3 | 4 | 5`
- `createdAt`, `updatedAt`: Date

### 1.4 `places`
- `_id`: ObjectId
- `slug`: string (unique)
- `name`: `{ en: string, ta?: string, hi?: string, local?: string }`
- `type`: `"heritage" | "temple_pilgrimage" | "wildlife" | "beach" | "hill_station" | "waterfall" | "museum" | "fort_palace" | "nature" | "market_food" | "adventure" | "other"`
- `tags`: string[] (indexed)
- `stateId`: ObjectId (ref `states_uts`, indexed)
- `districtId`: ObjectId (ref `districts`, indexed)
- `stateCode`: string (indexed)
- `districtSlug`: string (indexed)
- `location`: `{ type: "Point", coordinates: [lng, lat] }` (`2dsphere` index)
- `polygonValidated`: boolean (verified inside `districtId` / `stateId` boundary)
- `verificationTier`: `"tier1_hero" | "tier2_standard" | "tier3_long_tail"` (indexed)
- `verificationStatus`: `"verified" | "auto_checked" | "needs_verification" | "archived"` (indexed)
- `curationWave`: `1 | 2 | 3 | 4 | 5` (indexed)
- `photos`: `[{ url, caption, attribution, license, sourceUrl, fetchedAt }]`
- `keyNotes`:
  - `description`: `{ value: string | null, provenance?: FieldProvenance }`
  - `historySignificance`: `{ value: string | null, provenance?: FieldProvenance }`
  - `bestSeason`: `{ months: number[], label: string | null, provenance?: FieldProvenance }`
  - `bestTimeOfDay`: `{ value: string | null, provenance?: FieldProvenance }`
  - `openingHours`: `{ value: string | null, isUnverified: boolean, provenance?: FieldProvenance }`
  - `closedDays`: `{ value: string[], isUnverified: boolean, provenance?: FieldProvenance }`
  - `entryFees`: `{ indianAdultInr: number | null, indianChildInr: number | null, foreignAdultInr: number | null, cameraFeeInr: number | null, notes: string | null, isUnverified: boolean, provenance?: FieldProvenance }`
  - `recommendedDurationMinutes`: `{ value: number | null, provenance?: FieldProvenance }`
  - `crowdLevelByMonth`: `{ [month: string]: "low" | "moderate" | "high" | "peak" }`
  - `dressCodeAndEtiquette`: `{ value: string | null, provenance?: FieldProvenance }`
  - `darshanOrTicketBookingLinks`: `[{ label, url, official: boolean }]`
  - `safariSeasonsAndMonsoonClosures`: `{ openMonths: number[], closureNote: string | null, provenance?: FieldProvenance }`
  - `permits`: `{ required: boolean, permitType: "ILP" | "PAP" | "RAP" | "forest" | "none" | "unverified", notes: string | null, officialUrl: string | null, provenance?: FieldProvenance }`
  - `altitudeMeters`: number | null
  - `acclimatizationNotes`: string | null
  - `accessibility`: `{ wheelchairAccessible: boolean | null, stepFree: boolean | null, notes: string | null, provenance?: FieldProvenance }`
  - `safetyAndAdvisories`: `[{ text, source, sourceUrl, date }]`
  - `nearestHubs`: `{ railway: { name, distanceKm, isUnverified }, busStand: { name, distanceKm, isUnverified }, airport: { name, distanceKm, isUnverified } }`
  - `howToReach`: `[{ mode, summary, approxDurationMinutes, approxCostInr, isUnverified }]`
  - `nearbyPlaceIds`: ObjectId[]
  - `nearbyFood`: `[{ name, cuisine, dietaryTags: ("veg" | "jain" | "halal" | "vegan")[], approxCostForTwoInr: number | null, isUnverified: boolean }]`
  - `facilities`: string[] (`"drinking_water"`, `"restrooms"`, `"parking"`, `"cloakroom"`, `"guide_desk"`, `"ev_charging"`)
  - `festivals`: `[{ name, month, notes }]`
  - `localTips`: string[]
- `externalIds`: `{ osmType?: string, osmId?: string, wikidataId?: string, unescoId?: string, asiId?: string }` (sparse unique indexes for dedupe)
- `sourceRecords`: `FieldProvenance[]`
- `lastVerified`: Date | null
- `createdAt`, `updatedAt`: Date

### 1.5 `curated_trips` & `trips`
- `curated_trips`: Admin/editor-curated ready-made circuits for every state/UT (`half_day`, `1_day`, `weekend`, `3_day`, `5_day`, `7_day`, `10_day`, `14_day`, `30_day`), themes (`pilgrimage`, `road_trip`, `train_journey`, `wildlife`, `honeymoon`, `budget`, `family`, `senior`, `solo`), ordered `placeIds`, routing legs, and Cost Engine snapshot.
- `trips`: User-generated or customized trips (`ownerId`, `shareSlug`, `input`, `days[]` referencing verified `placeId`s, `routingLegs[]`, `costEstimate` LOW–HIGH INR breakdown, `pendingProposals[]` for AI chat diff confirmation, `generationMeta`).

### 1.6 `cost_rate_tables`
- `_id`: ObjectId
- `cityTier`: `"metro" | "tier2" | "tier3" | "rural"`
- `season`: `"peak" | "shoulder" | "off" | "festival_surge" | "monsoon"`
- `travelStyle`: `"budget" | "mid" | "premium"`
- `stayPerNightInr`: `{ low: number, high: number }`
- `foodPerDayInr`: `{ low: number, high: number }`
- `localTransportPerDayInr`: `{ low: number, high: number }`
- `activitiesGuidesPerDayInr`: `{ low: number, high: number }`
- `intercityRates`: `{ trainSleeperPerKm, train3ACPerKm, train2ACPerKm, stateBusPerKm, privateBusPerKm, cabPerKm, selfDriveFuelPerKm, tollPer100Km, flightBaseInr, flightPerKmInr }`
- `groupSharingRules`: `{ maxAdultsPerRoom: number, maxPaxPerCab: number, childStayFactor: number, childFoodFactor: number, seniorDiscountFactor: number }`
- `source`: string
- `lastUpdated`: Date
- `updatedBy`: ObjectId | null

### 1.7 Governance, Community & Operations Collections
- `import_jobs`: `{ pipeline, status, stateCode, stats: { fetched, inserted, updated, deduplicated, rejectedPolygon, errors }, logs[], startedAt, finishedAt, triggeredBy }`
- `error_reports`: `{ placeId, userId, field, currentValue, suggestedValue, note, sourceUrl, status: "open" | "in_review" | "resolved" | "rejected", resolvedBy, resolutionNote, createdAt }`
- `reviews_media`: `{ placeId, userId, rating, comment, photoUrl, photoLicense, status: "pending" | "approved" | "rejected", moderatedBy, createdAt }`
- `festivals_calendar`: `{ name, stateCodes[], districtSlugs[], startDate, endDate, isLongWeekend, crowdImpact, surgeMultiplier, notes }`
- `users`: `{ email, passwordHash, name, avatarUrl, authProviders, googleId, role: "user" | "editor" | "admin", status: "active" | "suspended", preferences: { language: "en" | "ta" | "hi", homeCity, homeCoordinates, dietary, accessibility }, wishlistPlaceIds[], createdAt, updatedAt }`
- `refresh_tokens`: `{ userId, tokenHash, familyId, expiresAt (TTL), revokedAt, userAgent }`
- `generation_logs`: `{ userId, tripId, provider, model, promptTokens, completionTokens, estimatedCostUsd, latencyMs, status, createdAt }`
- `feature_flags`: `{ _id: "global", flags: { enableGoogleOAuth, enableAiPlanner, enableCommunityUploads, enableLiveWeather, maintenanceMode }, aiConfig: { provider, model, userDailyCap, globalDailyCostUsd } }`
- `audit_logs`: `{ actorId, actorRole, action, targetType, targetId, diff, createdAt }`

---

## 2. Meilisearch Index Schema (`places_v1`)

- **Primary Key:** `id` (MongoDB `_id` string)
- **Searchable Attributes (ordered by weight):** `name_en`, `name_ta`, `name_hi`, `name_local`, `districtName`, `stateName`, `tags`, `description`
- **Filterable Attributes:** `stateCode`, `districtSlug`, `type`, `verificationTier`, `verificationStatus`, `curationWave`, `bestSeasonMonths`, `dietaryOptions`, `wheelchairAccessible`, `permitRequired`, `_geo`
- **Sortable Attributes:** `verificationTierRank`, `_geo`, `recommendedDurationMinutes`
- **Typo Tolerance:** Enabled (`minWordSizeForTypos: { oneTypo: 4, twoTypos: 8 }`)
- **Geo Field:** `_geo: { lat, lng }` for `"Trips from my city"` and radius queries.

---

## 3. Redis & BullMQ Keyspaces

| Key / Queue | Purpose | TTL / Retention |
|---|---|---|
| `bull:import-pipeline` | BullMQ queue for OSM, Wikidata, UNESCO, ASI, Protected Areas, data.gov.in jobs | Job retention 7d |
| `bull:ai-enrichment` | BullMQ queue for Tier 2 multi-source AI summarization jobs | Job retention 7d |
| `cache:weather:{lat}:{lng}` | Open-Meteo forecast cache | 6 hours |
| `cache:route:{hash}` | OSRM / ORS distance & duration cache | 7 days |
| `cache:trip:{hash}` | Grounded trip generation cache | 24 hours |
| `cap:ai:user:{userId}:{date}` | Per-user daily AI generation cap | 24 hours |
| `cost:ai:global:{date}` | Global daily AI spend guard | 48 hours |
| `ratelimit:{bucket}:{key}` | Express rate-limit counters | 1–15 minutes |
