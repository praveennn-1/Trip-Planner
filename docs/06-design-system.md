# BharatYatra Design System & UX Architecture

## 1. Visual Identity & Tokens

BharatYatra pairs a crisp, high-trust editorial travel aesthetic (Mindtrip / Wanderlog clarity) with warm Indian civic/heritage accents and high-contrast WCAG 2.1 AA legibility across **English, Tamil (`ta`), and Hindi (`hi`)**.

### 1.1 Color Palette (CSS Custom Properties)
| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `--bg-canvas` | `#F8FAFC` | `#090D16` | Page background |
| `--bg-surface` | `#FFFFFF` | `#111827` | Cards, drawers, sheets |
| `--bg-surface-muted` | `#F1F5F9` | `#1E293B` | Inset inputs, filter pills |
| `--brand-indigo` | `#1E293B` | `#0F172A` | Deep slate-indigo headers |
| `--brand-saffron` | `#D97706` | `#F59E0B` | Primary CTA & active highlights (AA contrast with dark text or `#B45309` with white text) |
| `--brand-teal` | `#0F766E` | `#14B8A6` | Verified Tier 1 badges, route accents |
| `--text-primary` | `#0F172A` | `#F8FAFC` | Headings, place titles, INR figures |
| `--text-secondary` | `#475569` | `#94A3B8` | Metadata, provenance, timestamps |
| `--border-subtle` | `#E2E8F0` | `#334155` | Card borders & dividers |
| `--status-verified` | `#047857` | `#34D399` | Tier 1 Hero verified |
| `--status-standard` | `#1D4ED8` | `#60A5FA` | Tier 2 Standard auto-checked |
| `--status-unverified` | `#B45309` | `#FBBF24` | Tier 3 / unverified field warning |

### 1.2 Typography & Multilingual Script Support
- **Latin:** `Plus Jakarta Sans` / `Inter` (`tabular-nums` for all INR amounts, distances, and durations).
- **Tamil (`ta`):** `Noto Sans Tamil` fallback stack with generous line-height (`1.65`) to prevent vowel-sign clipping.
- **Hindi (`hi`):** `Noto Sans Devanagari` fallback stack with `1.65` line-height for matra clarity.

---

## 2. Core UI Components (`shadcn/ui` + MapLibre GL + `@dnd-kit`)

1. **National Search & Map Home:**
   - Instant Meilisearch bar (typo-tolerant across English, Tamil, Hindi names + state/district facets).
   - Interactive **MapLibre GL** vector map of India with state/district boundaries, clustered place markers, and viewport-based bounding-box loading (`GET /api/v1/places/viewport?bbox=...`).
   - Quick entry points: `"Explore 28 States & 8 UTs"`, `"Trips from my city"`, `"Festival & Long-Weekend Planner"`, `"Plan a Trip"`.
2. **Place Key Notes Card (Progressive by Tier):**
   - Header: Name + local-language name, type badge, state/district breadcrumb, verification tier badge (`Tier 1 Hero` / `Tier 2 Standard` / `Tier 3 Needs Verification`), `lastVerified` timestamp, `"Compare"` toggle, `"Report an error"` button.
   - Structured sections: Overview & History, Timing & Crowd Calendar (12-month heatmap), INR Entry & Camera Fees (explicit `"Unverified"` badge when unknown), Permits / Safari / Altitude callouts (shown when applicable), How to Reach (nearest rail/bus/airport + distance), Nearby Food (`Veg` / `Jain` / `Halal` tags), Facilities & Festivals, Source & License Attribution footer.
3. **INR Cost Range Panel:**
   - Displays `₹LOW – ₹HIGH` total and per-person range, stacked category bars (`Stay`, `Food`, `Intercity`, `Local`, `Entry`, `Activities`, `10% Buffer`), Confidence badge (`High` / `Medium` / `Low`), expandable Assumptions list, and `"Fit My Budget"` interactive optimizer.
4. **Split-View Itinerary + MapLibre Workspace:**
   - Desktop (`1280px`): 52% scrollable day-by-day itinerary (`@dnd-kit` drag-and-drop stops with live OSRM travel-time recalculation) + 48% synchronized MapLibre GL map with day-colored pins and route lines.
   - Tablet (`768px`) & Mobile (`360px`): Sticky segmented toggle (`Itinerary` | `Map` | `Cost`), low-bandwidth image lazy-loading, thumb-friendly bottom navigation.
   - AI Chat Refinement Drawer: Natural-language edits (`"Make day 2 cheaper"`) returning a structured before/after diff + INR delta modal requiring explicit confirmation.
5. **Admin & Editor Console:**
   - Sidebar navigation: Coverage Dashboard (28 states + 8 UTs + ~800 districts), Place CRUD & Verification, Import Jobs (BullMQ), Duplicate Merge, Error-Report Queue, Tier-Promotion Queue (filtered by Wave 1–5), INR Rate-Table Editor, Curated-Trip Builder, Review/Photo Moderation, AI Cost Monitor, Feature Flags.

---

## 3. Responsive Wireframes (`1280px`, `768px`, `360px`)

```text
[1280px Desktop Home]
+------------------------------------------------------------------------------+
| [BharatYatra]  Explore India  Trips  From My City  Festivals  [EN|TA|HI] [In]|
+------------------------------------------------------------------------------+
| Search any state, district, or place in India... [Filters] [Plan a Trip]     |
+--------------------------------------+---------------------------------------+
| LEFT: State/District/Place Results   | RIGHT: MapLibre GL Vector Map         |
| - Tamil Nadu (Wave 1) · 38 districts |   [Clustered Pins + Viewport Load]    |
| - Rajasthan (Wave 2) · 50 districts  |   [Official India Boundary Layer]     |
| - Curated Trips (Half-day to 30-day) |                                       |
+--------------------------------------+---------------------------------------+

[360px Mobile Place / Trip View]
+---------------------------+
| BharatYatra   [EN|TA|HI]  |
| [Search India...]         |
| (Itinerary) (Map) (Cost)  |
| +-----------------------+ |
| | Place Card + Tier Tag | |
| | ₹1,800 - ₹2,600 / day | |
| | [Report Error] [Save] | |
| +-----------------------+ |
| [Home][Explore][Plan][Me] |
+---------------------------+
```
