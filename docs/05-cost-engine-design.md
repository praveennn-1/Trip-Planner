# INR Cost Engine Design Specification

## 1. Core Formula (Transparent, Deterministic, Admin-Editable)

All trip cost calculations run deterministically on the server using database-stored `cost_rate_tables` (never hardcoded prices, never LLM-estimated numbers).

$$\text{Total}_{\text{low/high}} = \text{Stay} + \text{Food} + \text{Intercity Transport} + \text{Local Transport} + \text{Entry Fees} + \text{Activities/Guides} + \text{Buffer (10\%)}$$

Where:
- $\text{Buffer} = 0.10 \times (\text{Stay} + \text{Food} + \text{Intercity} + \text{Local} + \text{Entry} + \text{Activities})$

---

## 2. Rate-Table Dimensions

Every rate row in `cost_rate_tables` is keyed by:
1. **City Tier:** `metro` (Delhi, Mumbai, Bengaluru, Chennai, Kolkata, Hyderabad, Pune, Ahmedabad) | `tier2` (Jaipur, Kochi, Varanasi, Udaipur, Chandigarh, etc.) | `tier3` (district towns) | `rural` (villages, remote hills, islands)
2. **Season:** `peak` | `shoulder` | `off` | `festival_surge` | `monsoon`
3. **Travel Style:** `budget` | `mid` | `premium`
4. **Group Size & Composition:**
   - `adults`, `children`, `seniors`
   - **Room Sharing:** `roomsNeeded = ceil((adults + 0.5 * children) / maxAdultsPerRoom)` (default `maxAdultsPerRoom = 2`, configurable in DB)
   - **Cab Sharing:** `cabsNeeded = ceil(totalPax / maxPaxPerCab)` (default `maxPaxPerCab = 4`)
   - **Child & Senior Factors:** DB-stored multipliers (`childFoodFactor`, `seniorDiscountFactor` for rail/entry where applicable)

Every rate table row stores `source` and `lastUpdated` and is editable via the Admin Rate-Table Editor.

---

## 3. Component Calculations

1. **Stay (`nights = max(0, days - 1)` or `days` if overnight):**
   - `stayLow = nights * roomsNeeded * rate.stayPerNightInr.low`
   - `stayHigh = nights * roomsNeeded * rate.stayPerNightInr.high`
2. **Food:**
   - `effectiveFoodPax = adults + seniors + (children * childFoodFactor)`
   - `foodLow = days * effectiveFoodPax * rate.foodPerDayInr.low`
   - `foodHigh = days * effectiveFoodPax * rate.foodPerDayInr.high`
3. **Intercity Transport (Origin → Destination + Multi-District Legs):**
   - Distance `dKm` comes from the Routing Engine (OSRM / Haversine fallback flagged).
   - Supported modes:
     - `train_sleeper`, `train_3ac`, `train_2ac` (per-km DB rate × pax, with senior factor if configured)
     - `bus_state`, `bus_private` (per-km DB rate × pax)
     - `flight_indicative` (`flightBaseInr + dKm * flightPerKmInr` × pax, marked indicative)
     - `cab` (`dKm * cabPerKm * cabsNeeded + tolls`)
     - `self_drive` (`dKm * selfDriveFuelPerKm * vehicles + tolls`)
   - Generates outbound deep links (IRCTC, RedBus, Skyscanner/Google Flights, Google Maps) with zero payment processing in v1.
4. **Local Transport:**
   - `localLow = days * cabsOrTransitUnits * rate.localTransportPerDayInr.low`
   - `localHigh = days * cabsOrTransitUnits * rate.localTransportPerDayInr.high`
5. **Entry & Camera Fees:**
   - Summed directly from each selected `Place.keyNotes.entryFees` (`indianAdultInr`, `indianChildInr`, `cameraFeeInr`).
   - If a place has `entryFees.isUnverified === true`, adds a conservative DB-configured unverified-entry range (`[0, fallbackEntryCap]`) and records an explicit assumption (`"Entry fee unverified for <Place>; estimated range included"`).
6. **Activities & Guides:**
   - Optional safari/guide/boating estimates from DB rate table × active days.

---

## 4. Output Contract

- **Itemized Per-Day & Total Breakdown:** Each category returns `{ low, high }` in INR.
- **Per-Person & Group Totals:** `{ group: { low, high }, perPerson: { low, high } }`.
- **Confidence Level:**
  - `high`: >= 80% of stops are Tier 1/2 with verified entry fees and OSRM-verified distances.
  - `medium`: 40–79% verified fees/distances or mixed seasonal data.
  - `low`: < 40% verified fees (heavy Tier 3 / unverified stops) or indicative flight estimates.
- **Assumptions List:** Explicit human-readable bullets (e.g., `"2 adults sharing 1 room"`, `"Peak season rates for Jaipur (Tier 2)"`, `"Entry fee unverified for 2 Tier-3 stops"`).
- **"Fit My Budget" Optimizer:** Given a `targetBudgetInr`, deterministically evaluates levers in order:
  1. Downgrade travel style (`premium → mid → budget`)
  2. Switch intercity mode (`flight/cab → train_3ac/train_sleeper/bus_state`)
  3. Trim optional paid activities/guides or suggest shorter duration / closer district alternatives
  Returns the adjusted breakdown + exact changes applied.
