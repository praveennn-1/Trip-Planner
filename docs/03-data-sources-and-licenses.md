# Data-Source & License Register

All imported and curated data in BharatYatra tracks per-field `source`, `sourceUrl`, `license`, `fetchedAt`, and `lastVerified`. No source is scraped in violation of `robots.txt` or Terms of Service.

---

## 1. Registered Data Pipelines

| # | Pipeline / Source | Scope & Fields | License | Attribution Requirement | Compliance & Legal Notes |
|---|---|---|---|---|---|
| 1 | **Official India Boundary Dataset** (Survey of India / DataMeet / Official GeoJSON) | 28 States, 8 UTs, ~800 District polygons & centroids | Open / Government Open Data License (GODL-India) or verified open boundary | Visible map & data attribution in footer and `/about/data-sources` | **FLAGGED FOR LEGAL REVIEW BEFORE LAUNCH:** Must depict India's official external borders accurately per Indian law before public production launch. |
| 2 | **OpenStreetMap (Overpass API & Nominatim)** | Coordinates, categories, names, local names, basic tags, nearby hubs | **ODbL 1.0** | Visible `© OpenStreetMap contributors` on MapLibre GL map and place cards | Respect Nominatim 1 req/sec policy, custom `User-Agent`, Overpass query throttling, and Redis caching. |
| 3 | **Wikidata + Wikipedia / Wikivoyage** | Multilingual labels (`en`, `ta`, `hi`), descriptions, history, UNESCO/heritage links, Wikimedia Commons images | **CC0 1.0** (Wikidata) / **CC BY-SA 4.0** (Wikipedia/Wikivoyage) / Commons per-file license | Visible source link + license badge + photographer attribution on every image | Query via official SPARQL & MediaWiki REST APIs with polite `User-Agent`; never scrape HTML aggressively. |
| 4 | **UNESCO World Heritage & ASI Lists** | Official Indian UNESCO sites & Archaeological Survey of India protected monuments | Public / Official Reference Lists (GODL-India / UNESCO Open Access) | Cite UNESCO WHC / ASI source URL and `fetchedAt` | Cross-reference with Wikidata/OSM for coordinates and polygon validation. |
| 5 | **Protected Areas Registry** | National Parks, Wildlife Sanctuaries, Tiger Reserves, safari seasons, monsoon closures | Official Wildlife Institute / MoEFCC / NTCA / Wikidata open records | Cite official park/reserve authority & `lastVerified` | Volatile fields (safari dates, fees, closures) carry explicit `lastVerified` timestamps. |
| 6 | **data.gov.in & Official State Tourism Boards** | District tourism directories, festival calendars, official booking links | **GODL-India** (data.gov.in) / Permitted official portals only | Cite dataset ID / tourism board URL | **Strict `robots.txt` & ToS gate:** Automated check before fetch; skip any portal whose ToS forbids automated ingestion. |
| 7 | **Editor & Moderated Community Submissions** | Tier 1 verification, local tips, error reports, user reviews & photos | Platform Contributor License (CC BY-SA / BharatYatra UGC terms) | Display contributor/editor verification badge | Community reviews/photos enter `pending` moderation queue; error reports enter admin review queue. |
| 8 | **AI Summarization Layer (Gemini / Pluggable)** | Tier 2 concise summaries synthesized strictly from 2+ stored source records | Derived from stored CC BY-SA / ODbL / GODL sources | Mark summary as `"AI-summarized from verified sources"` with source links | **Never sole source of a fact.** Cannot invent fees, hours, distances, permits, or places. |

---

## 2. Ingestion & Quality Rules

1. **Robots.txt & ToS Enforcement:** Every HTTP connector checks domain allow-list and `robots.txt` rules before fetching. Sites disallowing automated access are excluded and handled via manual editorial entry only.
2. **Point-in-Polygon Validation:** Every imported place coordinate `[lng, lat]` is validated against its assigned `districtId` and `stateId` GeoJSON polygon. Out-of-bounds coordinates are quarantined in the import review queue rather than silently published.
3. **Deduplication (Fuzzy Name + Geo-Distance):**
   - Exact external ID match (`osmId`, `wikidataId`, `unescoId`, `asiId`) merges into the existing record.
   - Otherwise, candidates within `500m` (or `2km` for large parks/beaches) with normalized Jaro-Winkler / token similarity `>= 0.82` are flagged as duplicates and merged or queued for admin duplicate merge.
4. **Volatile Field Freshness (`lastVerified`):**
   - Opening hours, closed days, entry/camera fees, darshan/safari prices, permits (ILP/PAP), and counts store `lastVerified`.
   - Missing or unverified volatile fields display `"unverified"`—never guessed or defaulted to `0` unless explicitly verified as free entry.
5. **Visible Attribution:** Every place page, map viewport, photo caption, and PDF export displays source attribution and license metadata.
