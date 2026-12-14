# TripCraft Design System & Responsive Wireframes

**Theme Inspiration:** Derived from the reference travel UI video (`Skyward`-style clean aviation/travel interface) and re-imagined with 100% original **TripCraft** branding, copy, and web/mobile patterns.

---

## 1. Visual Identity & Design Tokens

### 1.1 Color Palette (CSS Custom Properties)

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `--bg-canvas` | `#F5F7FB` | `#070D24` | Page background canvas |
| `--bg-surface` | `#FFFFFF` | `#0F183B` | Cards, drawers, modals |
| `--bg-surface-muted` | `#EEF1F7` | `#16224F` | Inset input tiles, segmented tracks |
| `--brand-navy-950` | `#0B1437` | `#060B22` | Hero header base, dark route cards |
| `--brand-navy-800` | `#1B286B` | `#1E327C` | Primary CTA gradient end |
| `--brand-accent` | `#2563EB` | `#38BDF8` | Active links, focus rings, accents |
| `--text-primary` | `#0F172A` | `#F8FAFC` | Headings, place names, prices |
| `--text-secondary` | `#64748B` | `#94A3B8` | Labels, metadata, timestamps |
| `--border-subtle` | `#E2E8F0` | `rgba(255,255,255,0.10)` | Card & divider hairlines |
| `--status-success` | `#10B981` | `#34D399` | Under-budget, verified badge |
| `--status-warning` | `#F59E0B` | `#FBBF24` | Tight schedule, moderate crowd |
| `--status-danger` | `#EF4444` | `#F87171` | Over-budget, closed day alert |

### 1.2 Map Day-Pin Palette (Color-coded by Day)
- Day 1: `#1E327C` (Midnight Indigo)
- Day 2: `#0EA5E9` (Sky Blue)
- Day 3: `#10B981` (Emerald)
- Day 4: `#F59E0B` (Amber)
- Day 5: `#8B5CF6` (Violet)
- Day 6: `#EC4899` (Rose)
- Day 7+: Cycles smoothly with numeric day badge (`D1-1`, `D1-2`)

### 1.3 Typography, Radii & Elevation
- **Font Family:** `'Plus Jakarta Sans', 'Inter', system-ui, sans-serif`; numbers & prices use `font-variant-numeric: tabular-nums`.
- **Radii:** Cards `24px` (`rounded-3xl`), nested selector tiles `16px` (`rounded-2xl`), pill buttons & segmented controls `9999px` (`rounded-full`).
- **Elevation:** Soft cool shadow `0 12px 32px -8px rgba(11, 20, 55, 0.08)` on overlapping planner and itinerary cards.
- **Signature Motifs:**
  - Deep navy gradient header (`linear-gradient(135deg, #0B1437 0%, #1E327C 100%)`) with subtle dotted world-map SVG watermark.
  - Perforated boarding-pass trip summary & route leg cards (semicircular left/right notches, vertical dashed divider, dotted flight/transit arc).
  - Floating frosted-glass pill bottom bar (`backdrop-blur-xl bg-white/85 dark:bg-[#0F183B]/85`) on mobile viewports (`360px` / `768px`).

---

## 2. Core Component Library (`client/src/components/ui` + `trip/`)
1. `NavyHeroHeader`: Dotted world-map header with greeting, quick status pill, and theme/language switch.
2. `PlannerCard`: Elevated overlapping card with pill mode switch (`Single City | Multi-City | Quick Escape`), inset origin/destination tiles, circular swap/add button, date/traveler/budget tiles, interest chips, and navy pill `Generate Itinerary` CTA.
3. `BoardingPassTripCard`: Dark-navy header strip + perforated ticket body showing route arc, total days, budget delta pill, and quick open/export actions.
4. `PlaceDetailCard`: Renders all 22 required place attributes cleanly with verification badge (`Verified <timestamp> · Confirm before you go`), accessibility icons, insider tip callout, and outbound booking link.
5. `RestaurantDetailCard`: Renders cuisine, `$–$$$$` cost-for-two, must-try dishes chips, dietary tags, reservation badge, and `"Why it fits this trip"`.
6. `SplitItineraryWorkspace`: Synchronized scrollable itinerary (`@dnd-kit` sortable stops) + Leaflet map with day-colored pins and route polylines.
7. `AIChatDiffDrawer`: Conversational prompt bar + mandatory visual before/after diff confirmation modal before applying edits.
8. `States`: Shimmer skeleton loaders for generation & cards, illustrated empty library state, and actionable error retry banners.

---

## 3. Responsive Wireframes (`1280px`, `768px`, `360px`)

### 3.1 Landing + Hero Planner (`1280px` Desktop)
```text
+-----------------------------------------------------------------------------+
| [TripCraft]   Destinations   Sample Trips   Pricing   About   [EN] [Moon] [Sign In] |
+-----------------------------------------------------------------------------+
|  DEEP NAVY BANNER (#0B1437 -> #1E327C) with Dotted World Map Watermark      |
|  "Plan a Verified, Bookable Trip in Seconds."                               |
|  +-----------------------------------------------------------------------+  |
|  | ( Single City )  ( Multi-City )  ( Weekend Escape )                   |  |
|  | [ Destination Autocomplete ]  (Swap/Add)  [ Dates / Days ]            |  |
|  | [ Travelers & Type ] [ Budget + Currency + Tier ] [ Pace & Transport ] |  |
|  | Interests: [Food] [Culture] [Nature] [History] [Photography] ...      |  |
|  | (            ✨ Generate Grounded Itinerary (Under 30s)            )   |  |
|  +-----------------------------------------------------------------------+  |
+-----------------------------------------------------------------------------+
|  How It Works (3 steps) | Featured Destinations (Boarding-Pass Cards) | FAQ |
+-----------------------------------------------------------------------------+
```

### 3.2 Split-View Itinerary + Interactive Map (`1280px` Desktop)
```text
+-----------------------------------------------------------------------------+
| Top Bar: Tokyo 5-Day Cultural & Food Escape | $1,420 / $1,500 (Under Budget)|
| [Undo] [Redo] [Share] [Export PDF/ICS] [Save]                               |
+-------------------------------------+---------------------------------------+
| LEFT: ITINERARY (52%)               | RIGHT: LEAFLET MAP (48%)              |
| [Overview] [Itinerary] [Budget]     |  +---------------------------------+  |
| [Stays] [Practical Guide]           |  |  Day Filter: [All][D1][D2][D3]  |  |
|                                     |  |     (Pin 1)---route---(Pin 2)   |  |
| Day 1: Asakusa & Old Edo (7.5h/10h) |  |            \                    |  |
| [Regenerate Day] [Google Maps]      |  |             (Pin 3)             |  |
| +---------------------------------+ |  +---------------------------------+  |
| | :: 09:00 Senso-ji Temple   1.5h | |                                       |
| |    Verified 2h ago · Confirm... | |  [ Floating AI Trip Copilot Chat ]    |
| |    [Replace] [Remove] [Details] | |  "Make Day 2 cheaper" -> [Diff Modal] |
| +---------------------------------+ |                                       |
|   ↓ Walk 12 min (0.9 km) · Free     |                                       |
| +---------------------------------+ |                                       |
| | Lunch: Kanda Matsuya ($$ · $34) | |                                       |
| +---------------------------------+ |                                       |
+-------------------------------------+---------------------------------------+
```

### 3.3 Mobile Planner & Split Toggle (`360px` & `768px`)
```text
+---------------------------+
| 4:46  TripCraft     (Bell)|  <- Deep Navy Header
| Where Are You Going?      |
| +-----------------------+ |
| | (Single) (Multi-City) | |
| | [ Where to?         ] | |
| | [ Dates ] [ Budget  ] | |
| | [  Generate Trip    ] | |
| +-----------------------+ |
| Featured Boarding Passes  |
| [TYO -> KYO | $1,420    ] |
|                           |
| (Home)(Trips)(Plan)(User) |  <- Frosted Pill Bottom Nav
+---------------------------+
```
*(In the mobile Trip View, a sticky segmented pill switches smoothly between `Itinerary` and `Map`, while keeping the AI Chat button and Day tabs thumb-reachable.)*
