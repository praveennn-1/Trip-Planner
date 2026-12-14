# Database & Cache Schema Specification

## 1. MongoDB Collections (Mongoose)

### 1.1 `users`
- `_id`: ObjectId
- `email`: string (unique, lowercase, indexed)
- `passwordHash`: string | null (null for Google-only users)
- `name`: string
- `avatarUrl`: string | null
- `authProviders`: `("local" | "google")[]`
- `googleId`: string | null (sparse unique index)
- `role`: `"user" | "admin"` (default `"user"`)
- `status`: `"active" | "suspended"` (default `"active"`)
- `preferences`: `{ currency: string (default "USD"), language: string (default "en"), theme: "light" | "dark" | "system" }`
- `passwordResetTokenHash`: string | null
- `passwordResetExpiresAt`: Date | null
- `createdAt`, `updatedAt`: Date

### 1.2 `refresh_tokens`
- `_id`: ObjectId
- `userId`: ObjectId (ref `users`, indexed)
- `tokenHash`: string (unique)
- `familyId`: string (indexed, for reuse detection)
- `expiresAt`: Date (TTL index `expireAfterSeconds: 0`)
- `revokedAt`: Date | null
- `userAgent`: string
- `createdAt`: Date

### 1.3 `trips`
- `_id`: ObjectId
- `ownerId`: ObjectId | null (ref `users`, indexed; null allowed for unauthenticated quick sample previews until saved)
- `title`: string
- `status`: `"draft" | "saved" | "archived"` (indexed)
- `isFavorite`: boolean (default `false`)
- `isSample`: boolean (default `false`, indexed)
- `isFlagged`: boolean (default `false`, indexed)
- `flagReason`: string | null
- `share`: `{ enabled: boolean, slug: string | null (sparse unique), viewCount: number }`
- `collaborators`: `[{ userId?: ObjectId, email: string, role: "view" | "edit", invitedAt: Date }]`
- `sharedNotes`: string
- `input`: normalized `TripGenerateInput` object (destinations, dates/numDays, travelers, tripType, budget, interests, pace, transportMode, dietary, accessibilityNeeds, mustSee, avoid, stayLocation)
- `overview`: `{ summary, bestTimeToVisit, weatherSummary, weatherForecast[], localCurrency, fxRateToUserCurrency, primaryLanguage, plugType, voltage, visaEntryNote, safetyLevel, emergencyNumbers[], tippingCulture }`
- `costBreakdown`: `{ currency, stay, food, transport, activities, misc, total, perDay, targetBudgetTotal, budgetDelta, budgetStatus: "under" | "within" | "over" }`
- `days`: `DayPlan[]`
  - `dayNumber`: number
  - `date`: string | null
  - `city`: string
  - `theme`: string
  - `activeHours`: number (`<= 10`)
  - `stops`: `ItineraryStop[]` (slot: `morning|afternoon|evening`, startTime, endTime, place: `PlaceCard`, transitFromPrev: `{ mode, durationMinutes, distanceKm, approxCost } | null`)
  - `meals`: `{ breakfast: RestaurantCard, lunch: RestaurantCard, dinner: RestaurantCard }`
  - `restBuffer`: `{ startTime, endTime, suggestion }`
  - `rainyDayAlternative`: `{ title, description, placeId?: string }`
- `staySuggestions`: `[{ area, tier: "budget" | "mid" | "luxury", name, pricePerNight, currency, whyThisArea, bookingUrl }]`
- `practicalGuide`: `{ localTransport, localPhrases: [{ phrase, phonetic, meaning }], culturalDos[], culturalDonts[], scamWarnings[], packingList: [{ category, items[] }], day0ArrivalPlan, departurePlan, bookingDeepLinks: { flightsUrl, hotelsUrl, activitiesUrl } }`
- `pendingProposals`: `[{ proposalId, prompt, summary, diff, proposedDays, proposedCostBreakdown, createdAt, expiresAt }]`
- `generationMeta`: `{ promptVersion, provider, model, cached, generatedAt }`
- `createdAt`, `updatedAt`: Date

### 1.4 `places_cache`
- `_id`: ObjectId
- `cacheKey`: string (unique, e.g. `osm:poi:lat:lng:radius`)
- `provider`: `"osm" | "google" | "foursquare"`
- `kind`: `"autocomplete" | "attraction" | "restaurant" | "stay"`
- `payload`: Mixed (normalized `PlaceCard` / `RestaurantCard` / `DestinationSuggestion[]`)
- `lastVerifiedAt`: Date
- `expiresAt`: Date (TTL index `expireAfterSeconds: 0`)

### 1.5 `generation_logs`
- `_id`: ObjectId
- `userId`: ObjectId | null (indexed)
- `tripId`: ObjectId | null
- `destinationLabel`: string (indexed)
- `promptVersion`: string
- `provider`: string
- `model`: string
- `promptTokens`: number
- `completionTokens`: number
- `estimatedCostUsd`: number
- `latencyMs`: number
- `cacheHit`: boolean
- `retried`: boolean
- `status`: `"success" | "failed" | "guard_blocked"` (indexed)
- `errorCode`: string | null
- `createdAt`: Date (indexed)

### 1.6 `featured_destinations`
- `_id`: ObjectId
- `slug`: string (unique)
- `name`: string
- `country`: string
- `region`: string
- `coordinates`: `{ lat, lng }`
- `tagline`: string
- `heroImage`: `AttributionImage`
- `startingBudgetUsd`: number
- `recommendedDays`: number
- `highlights`: string[]
- `isActive`: boolean
- `sortOrder`: number

### 1.7 `system_settings` (singleton + feature flags)
- `_id`: `"global"`
- `aiProvider`: `"gemini" | "mock"`
- `aiModel`: string
- `userDailyGenCap`: number (default `10`)
- `globalDailyCostUsd`: number (default `25`)
- `featureFlags`: `{ enableGoogleOAuth: boolean, enableLiveWeather: boolean, enableCollaborators: boolean, maintenanceMode: boolean }`
- `updatedBy`: ObjectId | null
- `updatedAt`: Date

### 1.8 `contact_messages` & `audit_logs`
- `contact_messages`: `{ name, email, subject, message, status: "new" | "resolved", createdAt }`
- `audit_logs`: `{ actorId, action, targetType, targetId, meta, createdAt }`

---

## 2. Redis Keyspaces & TTLs

| Key Pattern | Purpose | TTL |
|---|---|---|
| `places:auto:{normalizedQuery}` | OSM Nominatim destination autocomplete | 7 days (`604800s`) |
| `places:pool:{lat}:{lng}:{interestsHash}` | Overpass + image candidate pool | 24 hours (`86400s`) |
| `enrich:weather:{lat}:{lng}:{dateRange}` | Open-Meteo weather cache | 6 hours (`21600s`) |
| `enrich:fx:{base}` | ExchangeRate API daily rates | 12 hours (`43200s`) |
| `trip:gen:{normalizedRequestHash}` | Identical trip generation 24h cache | 24 hours (`86400s`) |
| `cap:user:{userId}:{YYYY-MM-DD}` | Per-user daily generation counter | 24 hours (`86400s`) |
| `cost:global:{YYYY-MM-DD}` | Global daily USD AI spend accumulator | 48 hours (`172800s`) |
| `ratelimit:{bucket}:{ipOrUser}` | Express rate-limiter sliding counters | 1–15 minutes |
| `collab:presence:{tripId}` | Hash of active userIds + timestamps | 60 seconds |
