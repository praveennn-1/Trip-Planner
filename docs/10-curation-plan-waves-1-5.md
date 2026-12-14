# BharatYatra — Nationwide Curation Plan (Waves 1–5)

## 1. Executive Summary
BharatYatra launches with all **28 States and 8 Union Territories (36 administrative units)** and **801 districts** populated in MongoDB (`2,470` initial places across Tier 1 Hero, Tier 2 Standard, and Tier 3 Long Tail). Editorial verification and promotion from `tier3_long_tail` → `tier2_standard` → `tier1_hero` follow 5 structured regional waves managed inside `/admin` (`Waves 1–5 Queue`).

## 2. Wave Breakdown & Seeded Baseline

| Wave | Region | States & Union Territories | Baseline Seeded Places | Editorial Priority |
|---|---|---|---|---|
| **Wave 1** | South India | Andhra Pradesh (`AP`), Karnataka (`KA`), Kerala (`KL`), Tamil Nadu (`TN`), Telangana (`TS`), Puducherry (`PY`), Lakshadweep (`LD`) | **723** | UNESCO temple/heritage corridors, Western Ghats wildlife, coastal & island permit rules (Agatti/Bangaram) |
| **Wave 2** | West India | Goa (`GA`), Gujarat (`GJ`), Maharashtra (`MH`), Rajasthan (`RJ`), Dadra & Nagar Haveli and Daman & Diu (`DN`) | **601** | Rajput forts, Rann of Kutch permits, Konkan & Sahyadri forts, Gir safari booking links |
| **Wave 3** | North + Central India | Chandigarh (`CH`), Chhattisgarh (`CG`), Delhi (`DL`), Haryana (`HR`), Himachal Pradesh (`HP`), Madhya Pradesh (`MP`), Punjab (`PB`), Uttar Pradesh (`UP`), Uttarakhand (`UT`) | **459** | Taj/Braj circuit, Char Dham seasonal closures, tiger reserves (Bandhavgarh/Kanha/Corbett), mountain weather cautions |
| **Wave 4** | East + Northeast India | Arunachal Pradesh (`AR`), Assam (`AS`), Bihar (`BR`), Jharkhand (`JH`), Manipur (`MN`), Meghalaya (`ML`), Mizoram (`MZ`), Nagaland (`NL`), Odisha (`OD`), Sikkim (`SK`), Tripura (`TR`), West Bengal (`WB`) | **502** | **ILP / RAP / PAP** permits (`AR`, `MZ`, `NL`, `MN`, `SK` North/East), Hornbill & Durga Puja seasonal surge flags |
| **Wave 5** | Himalayan UTs + Islands | Andaman & Nicobar Islands (`AN`), Jammu & Kashmir (`JK`), Ladakh (`LA`) | **185** | High-altitude AMS warnings (>3,000m in Ladakh/Spiti), Nubra/Pangong inner-line permits, Andaman tribal/reef restricted island advisories |

## 3. Tier Promotion Criteria & SLA
1. **Tier 3 → Tier 2 (`tier2_standard`):**
   - Point-in-polygon validated against the active 36-state / 801-district boundary dataset.
   - Deduplicated within 250m + trigram name similarity inside Admin `Duplicate Merge`.
   - Cross-checked with 2+ open sources (OpenStreetMap + Wikidata/Wikipedia/ASI/Protected Area).
   - Volatile fields (`entryFees`, `openingHours`, `closedDays`) explicitly marked `isUnverified: true` unless verified.
2. **Tier 2 → Tier 1 (`tier1_hero`):**
   - Editor verifies official state tourism / ASI / forest department tariff and timings.
   - Attaches licensed image (Wikimedia Commons CC BY-SA / CC0 / Unsplash with attribution).
   - Completes dress code, accessibility flags, permit info, and nearest railway/bus/airport hubs.
   - Records `lastVerified` timestamp via Admin `Waves 1–5 Queue` promotion action.

## 4. Zero-Fabrication & Legal Guardrails
- Unknown volatile fields NEVER display guessed numbers; UI renders `Unverified` + `"Confirm locally"` disclaimer.
- All boundary polygons carry explicit attribution and legal review notice in the footer and `/docs/03-data-sources-and-licenses.md` prior to public commercial launch.
