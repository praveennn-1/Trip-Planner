# Place Verification Tiers & Curation Wave Specification

## 1. Three-Tier Place Model

| Tier | Code | Target Places | Verification Standard | Required Fields | UI Badge & Behavior |
|---|---|---|---|---|---|
| **Tier 1: Hero** | `tier1_hero` | UNESCO World Heritage sites, top places per district, National Parks & Tiger Reserves, major pilgrimage sites | **Human-verified** by editor/admin against official sources | Full Place Key Notes: multilingual names, coordinates, licensed photo, description, history, best season/time, verified hours & closed days, verified INR fees, duration, crowd by month, etiquette, booking links, permits/safari/altitude (if applicable), nearest rail/bus/airport, how to reach, nearby food/places, safety advisory, `lastVerified` | Green `"Verified Hero"` badge + `lastVerified` date + `"Report an error"` |
| **Tier 2: Standard** | `tier2_standard` | ASI-protected monuments, wildlife sanctuaries, beaches, hill stations, waterfalls, museums | **2+ consistent sources** (e.g., OSM + Wikidata/Wikipedia/ASI), AI-summarized strictly from those sources, auto-checked | Name, type, state/district, polygon-validated coordinates, description + history summary from 2+ sources, best season, nearest hubs (computed/sourced), source links; unknown volatile fields marked `"unverified"` | Blue `"Standard · Auto-Checked"` badge + source citations + `"unverified"` markers where applicable |
| **Tier 3: Long Tail** | `tier3_long_tail` | Small, local, and offbeat places from open map data (OSM/Overpass) | **Automated import**, polygon-validated & deduplicated | Name, type, state, district, coordinates, OSM source & ODbL attribution; volatile fields marked `"unverified"` | Amber `"Needs Verification"` tag + prompt to report/verify details |

---

## 2. Zero-Fabrication & `"Unverified"` Rules

1. **Never fabricate** a place, entry fee, opening hour, closed day, permit requirement, or distance.
2. If `entryFees.isUnverified === true`, UI renders `"Entry fee: Unverified (confirm locally)"` and Cost Engine uses a conservative tier-based fallback range flagged as an explicit assumption.
3. If `openingHours.isUnverified === true`, UI renders `"Hours: Unverified"`.
4. District counts, place counts, and coverage percentages are always queried live from MongoDB—never hardcoded in copy or UI.

---

## 3. Curation Waves (Tier Promotion Order)

All 28 states and 8 UTs launch live with Tier 3 + Tier 2 + seeded Tier 1 coverage. Editorial promotion from Tier 3 → Tier 2 → Tier 1 proceeds in 5 structured waves:

| Wave | Region | States & Union Territories |
|---|---|---|
| **Wave 1** | South | Andhra Pradesh, Karnataka, Kerala, Tamil Nadu, Telangana, Puducherry, Lakshadweep |
| **Wave 2** | West | Goa, Gujarat, Maharashtra, Rajasthan, Dadra & Nagar Haveli and Daman & Diu |
| **Wave 3** | North + Central | Chandigarh, Chhattisgarh, Delhi, Haryana, Himachal Pradesh, Madhya Pradesh, Punjab, Uttar Pradesh, Uttarakhand |
| **Wave 4** | East + Northeast | Arunachal Pradesh, Assam, Bihar, Jharkhand, Manipur, Meghalaya, Mizoram, Nagaland, Odisha, Sikkim, Tripura, West Bengal |
| **Wave 5** | Himalayan UTs + Islands | Andaman & Nicobar Islands, Jammu & Kashmir, Ladakh |

### Promotion Workflow
1. **Tier 3 → Tier 2:** Automated enrichment matches OSM record with Wikidata/Wikipedia/ASI/Protected Area source, validates polygon & dedupe, generates source-grounded summary, passes auto-checks.
2. **Tier 2 → Tier 1:** Editor reviews in Admin Tier-Promotion Queue (filtered by Wave 1–5), verifies volatile fields (hours, fees, permits, booking URLs, nearest hubs, safety advisories), attaches licensed photo, sets `lastVerified = now`, and promotes to `tier1_hero`.
