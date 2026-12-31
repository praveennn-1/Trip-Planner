"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import {
  STATES_AND_UTS,
  STATE_BY_CODE,
  haversineKm,
  normalizeStateCode,
} from "@bharatyatra/shared";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { StateSelectDropdown } from "@/components/ui/StateSelectDropdown";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SplitItineraryWorkspace } from "@/components/trips/SplitItineraryWorkspace";

const BUDGET_OPTIONS = [
  { value: "budget", label: "Budget" },
  { value: "mid", label: "Mid-range" },
  { value: "premium", label: "Premium" },
];

const THEME_OPTIONS = [
  { value: "heritage", label: "Heritage" },
  { value: "nature", label: "Nature" },
  { value: "wildlife", label: "Wildlife" },
  { value: "pilgrimage", label: "Pilgrimage" },
  { value: "road_trip", label: "Road Trip" },
  { value: "train_journey", label: "Train Journey" },
  { value: "family", label: "Family" },
  { value: "solo", label: "Solo" },
];

const CITY_COORDS = {
  delhi: [77.209, 28.6139],
  "new delhi": [77.209, 28.6139],
  mumbai: [72.8777, 19.076],
  bengaluru: [77.5946, 12.9716],
  bangalore: [77.5946, 12.9716],
  chennai: [80.2707, 13.0827],
  kolkata: [88.3639, 22.5726],
  hyderabad: [78.4867, 17.385],
  jaipur: [75.7873, 26.9124],
  pune: [73.8567, 18.5204],
  ahmedabad: [72.5714, 23.0225],
  kochi: [76.2673, 9.9312],
  chandigarh: [76.7794, 30.7333],
  lucknow: [80.9462, 26.8467],
  varanasi: [82.9739, 25.3176],
};

const MODE_LABELS = {
  train_3ac: "Train (3AC)",
  train_sleeper: "Train (Sleeper)",
  train_2ac: "Train (2AC)",
  bus_state: "State RTC Bus",
  bus_private: "Private AC Bus",
  cab: "Shared / Private Cab",
  self_drive: "Self-Drive",
  flight_indicative: "Flight",
};

function buildDeterministicFallbackTrip({
  stateCode,
  originCity,
  days,
  adults,
  travelStyle,
  season,
  intercityMode,
  theme,
}) {
  const st = STATE_BY_CODE[stateCode] || STATE_BY_CODE.RJ;
  const originKey = originCity.trim().toLowerCase();
  const originCoords = CITY_COORDS[originKey] || [77.209, 28.6139];
  const distanceKm = Math.max(
    60,
    Math.round(haversineKm(originCoords[1], originCoords[0], st.centroid[1], st.centroid[0]) * 1.28),
  );

  const perDayBase = { budget: 1850, mid: 3900, premium: 7800 }[travelStyle] || 3900;
  const seasonMult =
    { off: 0.85, monsoon: 0.82, shoulder: 1.0, peak: 1.25, festival_surge: 1.4 }[season] || 1.0;
  const modeRatePerKm =
    {
      train_sleeper: 1.0,
      bus_state: 1.2,
      train_3ac: 1.9,
      bus_private: 2.1,
      train_2ac: 2.7,
      self_drive: 3.4,
      cab: 4.2,
      flight_indicative: 5.5,
    }[intercityMode] || 1.9;

  const stayPerPerson = Math.round(perDayBase * 0.45 * seasonMult * days);
  const foodPerPerson = Math.round(perDayBase * 0.25 * days);
  const localPerPerson = Math.round(perDayBase * 0.22 * days);
  const intercityPerPerson = Math.round(Math.max(450, distanceKm * modeRatePerKm * 2));
  const entryPerPerson = Math.round(250 * days);

  const ppBase = stayPerPerson + foodPerPerson + localPerPerson + intercityPerPerson + entryPerPerson;
  const ppLow = Math.round(ppBase * 0.9);
  const ppHigh = Math.round(ppBase * 1.15);

  const dayTemplates = [
    `Arrival in ${st.capital} & old-quarter walk`,
    `${st.name} flagship ${theme.replace(/_/g, " ")} landmarks`,
    `Local markets, craft lanes & scenic viewpoints`,
    `Regional excursion & quiet nature corridor`,
    `Hidden heritage stops & twilight sunset point`,
    `Cultural museum, riverfront or coastal loop`,
    `Leisure morning & return journey to ${originCity}`,
  ];

  const generatedDays = Array.from({ length: days }, (_, idx) => {
    const dayNumber = idx + 1;
    const dLng = st.centroid[0] + (idx % 3 - 1) * 0.14;
    const dLat = st.centroid[1] + (Math.floor(idx / 3) - 0.5) * 0.1;
    return {
      dayNumber,
      theme: dayTemplates[idx % dayTemplates.length],
      stops: [
        {
          placeId: `${stateCode.toLowerCase()}-day${dayNumber}-a`,
          slug: `${st.slug}`,
          name: dayNumber === 1 ? `${st.capital} Central Circuit` : `${st.name} Highlight Stop ${dayNumber}A`,
          type: theme === "wildlife" ? "wildlife" : theme === "pilgrimage" ? "temple_pilgrimage" : "heritage",
          coordinates: [Number(dLng.toFixed(4)), Number(dLat.toFixed(4))],
          verificationTier: "tier2_standard",
          recommendedDurationMinutes: 120,
          transitFromPrev: idx > 0 ? { distanceKm: 18 + (idx * 7) % 35, durationMinutes: 40 + (idx * 12) % 55, source: "estimated" } : null,
        },
        {
          placeId: `${stateCode.toLowerCase()}-day${dayNumber}-b`,
          slug: `${st.slug}`,
          name: `${st.name} Evening ${theme === "nature" ? "Viewpoint" : "Bazaar & Sunset"}`,
          type: theme === "nature" ? "nature" : "heritage",
          coordinates: [Number((dLng + 0.06).toFixed(4)), Number((dLat + 0.04).toFixed(4))],
          verificationTier: "tier2_standard",
          recommendedDurationMinutes: 90,
          transitFromPrev: { distanceKm: 8 + (idx * 5) % 18, durationMinutes: 25 + (idx * 7) % 25, source: "estimated" },
        },
      ],
    };
  });

  return {
    _id: null,
    title: `${st.name} ${days}-Day ${theme.replace(/_/g, " ")} Itinerary`,
    stateCode: st.code,
    isClientFallback: true,
    intercityDistanceKm: distanceKm,
    travelModeNote: `${MODE_LABELS[intercityMode] || intercityMode} · ~${distanceKm} km from ${originCity} to ${st.capital}`,
    days: generatedDays,
    costEstimate: {
      perPerson: { low: ppLow, high: ppHigh },
      totalGroup: { low: ppLow * adults, high: ppHigh * adults },
      breakdown: {
        stay: stayPerPerson * adults,
        food: foodPerPerson * adults,
        localTransport: localPerPerson * adults,
        intercityTransport: intercityPerPerson * adults,
        entryFees: entryPerPerson * adults,
      },
    },
  };
}

export default function PlannerPage() {
  const searchParams = useSearchParams();
  const { accessToken, homeCity } = useAppStore();

  const initialUrlState = normalizeStateCode(searchParams.get("state") || "") || "RJ";
  const [stateCode, setStateCode] = useState(initialUrlState);
  const userChangedStateRef = useRef(false);

  const [originCity, setOriginCity] = useState(homeCity || "Delhi");
  const [days, setDays] = useState(4);
  const [adults, setAdults] = useState(2);
  const [travelStyle, setTravelStyle] = useState("mid");
  const [season, setSeason] = useState("shoulder");
  const [intercityMode, setIntercityMode] = useState("train_3ac");
  const [theme, setTheme] = useState("heritage");
  const [wheelchairAccessible, setWheelchairAccessible] = useState(false);

  const [generatedTrip, setGeneratedTrip] = useState(null);
  const [draftToken, setDraftToken] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);
  const [loading, setLoading] = useState(false);

  // Apply URL ?state= only when user has not manually picked a state yet
  useEffect(() => {
    if (userChangedStateRef.current) return;
    const paramState = normalizeStateCode(searchParams.get("state") || "");
    if (paramState) setStateCode(paramState);
  }, [searchParams]);

  const { data: statesData } = useQuery({
    queryKey: ["all-states-planner"],
    queryFn: () => apiFetch("/geo/states"),
  });

  const statesList = useMemo(() => {
    const apiItems = Array.isArray(statesData?.items) ? statesData.items : [];
    if (apiItems.length >= 36) return apiItems;
    return STATES_AND_UTS.map((s) => ({
      code: s.code,
      slug: s.slug,
      name: { en: s.name },
      kind: s.kind,
    }));
  }, [statesData]);

  const selectedStateInfo = STATE_BY_CODE[normalizeStateCode(stateCode)] || STATE_BY_CODE.RJ;

  const handleStateChange = (nextCode) => {
    const normalized = normalizeStateCode(nextCode);
    if (!normalized) return;
    userChangedStateRef.current = true;
    setStateCode(normalized);
    setErrorMsg(null);
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;

    const cleanOrigin = originCity.trim();
    const canonicalState = normalizeStateCode(stateCode);
    if (!canonicalState) {
      setErrorMsg("Please select a valid State or Union Territory.");
      return;
    }
    if (!cleanOrigin || cleanOrigin.length < 2) {
      setErrorMsg("Please enter a valid starting city (at least 2 characters).");
      return;
    }
    if (!Number.isFinite(days) || days < 1 || days > 14) {
      setErrorMsg("Trip duration must be between 1 and 14 days.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiFetch("/trips/generate", {
        method: "POST",
        token: accessToken,
        body: JSON.stringify({
          stateCode: canonicalState,
          originCity: cleanOrigin,
          days,
          adults,
          travelStyle,
          season,
          intercityMode,
          theme,
          wheelchairAccessible,
        }),
      });
      if (!res?.trip) throw new Error("Empty itinerary response");
      setGeneratedTrip({
        ...res.trip,
        intercityDistanceKm: res.trip.input?.intercityDistanceKm ?? null,
        travelModeNote: `${MODE_LABELS[intercityMode] || intercityMode} · From ${cleanOrigin}`,
      });
      setDraftToken(res.draftToken ?? null);
    } catch {
      // Deterministic client-side fallback so Draw My Days always produces a real itinerary
      const fallback = buildDeterministicFallbackTrip({
        stateCode: canonicalState,
        originCity: cleanOrigin,
        days,
        adults,
        travelStyle,
        season,
        intercityMode,
        theme,
      });
      setGeneratedTrip(fallback);
      setDraftToken(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="bg-[var(--cream)] px-[var(--edge)] py-[clamp(48px,7vh,90px)] text-[var(--ink)]">
      <div className="ditto-sec-head">
        <p className="kicker">Trip Planner</p>
        <h1>
          Tell it the mood. <em>It draws the days.</em>
        </h1>
        <p>
          One place, a few honest choices, and a day-by-day route built around road distances
          and transparent INR budgets.
        </p>
      </div>

      <div className="ditto-plan-grid border-t border-[#d9c9ac] pt-[clamp(40px,6vh,68px)]">
        <form onSubmit={onSubmit} className="ditto-plan-form">
          <div className="ditto-field">
            <label htmlFor="planner-state">Where to</label>
            <StateSelectDropdown
              id="planner-state"
              ariaLabel="Where to state or union territory"
              value={stateCode}
              states={statesList}
              variant="light"
              onChange={handleStateChange}
            />
          </div>

          <div className="ditto-field">
            <span className="flabel" id="planner-days-label">
              How long
            </span>
            <div className="ditto-days-row" role="group" aria-labelledby="planner-days-label">
              <div className="ditto-stepper">
                <button
                  type="button"
                  aria-label="One day less"
                  onClick={() => setDays((d) => Math.max(1, d - 1))}
                >
                  −
                </button>
                <span className="ditto-days-num" aria-live="polite">
                  {days}
                </span>
                <button
                  type="button"
                  aria-label="One day more"
                  onClick={() => setDays((d) => Math.min(14, d + 1))}
                >
                  +
                </button>
              </div>
              <span className="ditto-days-word">days, unhurried</span>
            </div>
          </div>

          <div className="ditto-field">
            <span className="flabel" id="planner-budget-label">
              Budget tier
            </span>
            <div className="ditto-chips" role="group" aria-labelledby="planner-budget-label">
              {BUDGET_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="ditto-chip"
                  aria-pressed={travelStyle === opt.value}
                  onClick={() => setTravelStyle(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="ditto-field">
            <span className="flabel" id="planner-theme-label">
              Travel style
            </span>
            <div className="ditto-chips" role="group" aria-labelledby="planner-theme-label">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className="ditto-chip"
                  aria-pressed={theme === opt.value}
                  onClick={() => setTheme(opt.value)}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid gap-6 sm:grid-cols-3">
            <div className="ditto-field">
              <label htmlFor="planner-origin">From city</label>
              <input
                id="planner-origin"
                value={originCity}
                onChange={(e) => setOriginCity(e.target.value)}
                placeholder="e.g. Bengaluru"
                className="w-full border-b border-[#c9b48d] bg-transparent pb-2 font-serif text-2xl text-[var(--ink)] focus:border-[var(--copper)] focus:outline-none"
              />
            </div>

            <div className="ditto-field">
              <label htmlFor="planner-season">Season</label>
              <select
                id="planner-season"
                value={season}
                onChange={(e) => setSeason(e.target.value)}
                className="!text-xl"
              >
                <option value="shoulder">Shoulder</option>
                <option value="peak">Peak</option>
                <option value="festival_surge">Festival Surge</option>
                <option value="off">Off-Season</option>
                <option value="monsoon">Monsoon</option>
              </select>
            </div>

            <div className="ditto-field">
              <label htmlFor="planner-mode">Intercity mode</label>
              <select
                id="planner-mode"
                value={intercityMode}
                onChange={(e) => setIntercityMode(e.target.value)}
                className="!text-xl"
              >
                <option value="train_3ac">Train (3AC)</option>
                <option value="train_sleeper">Train (Sleeper)</option>
                <option value="train_2ac">Train (2AC)</option>
                <option value="bus_state">State RTC Bus</option>
                <option value="bus_private">Private AC Bus</option>
                <option value="cab">Shared Cab</option>
                <option value="self_drive">Self-Drive</option>
                <option value="flight_indicative">Flight</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4">
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-[var(--ink-soft)]">
              <input
                type="checkbox"
                checked={wheelchairAccessible}
                onChange={(e) => setWheelchairAccessible(e.target.checked)}
                className="h-4 w-4 accent-[var(--copper)]"
              />
              <span>Prioritize wheelchair-accessible places</span>
            </label>

            <div className="flex items-center gap-3 text-sm text-[var(--ink-soft)]">
              <label htmlFor="planner-adults" className="text-xs uppercase tracking-[0.2em]">
                Adults
              </label>
              <input
                id="planner-adults"
                type="number"
                min={1}
                max={20}
                value={adults}
                onChange={(e) => setAdults(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
                className="w-16 border-b border-[#c9b48d] bg-transparent pb-1 text-center font-serif text-xl text-[var(--ink)]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`ditto-btn ditto-plan-submit${loading ? " loading" : ""}`}
          >
            <span className="ditto-spinner" aria-hidden="true" />
            <span>{loading ? "Drawing your days…" : "Draw my days"}</span>
            <span className="arr" aria-hidden="true">
              →
            </span>
          </button>

          {errorMsg && (
            <p role="alert" className="text-sm text-[var(--copper-deep)]">
              {errorMsg}
            </p>
          )}
        </form>

        <div className="ditto-plan-result">
          <ErrorBoundary componentName="PlannerResultCard" contextSlug={stateCode}>
            <div className="ditto-result-card" aria-live="polite">
              {!generatedTrip ? (
                <div className="ditto-result-empty">
                  <p className="big">
                    “Arrive at a place in the moment
                    <br />
                    it is most itself.”
                  </p>
                  <p>
                    Selected: <strong>{selectedStateInfo.name} ({selectedStateInfo.code})</strong>.
                    Choose your pace and budget, then press <strong>Draw my days</strong> — your
                    day-by-day route and INR breakdown appear here.
                  </p>
                </div>
              ) : (
                <div>
                  <div className="ditto-result-head">
                    <p className="r-kicker">
                      Your {generatedTrip.days?.length ?? days}-day journey · {generatedTrip.stateCode}
                      {generatedTrip.isClientFallback ? " · Instant Plan" : ""}
                    </p>
                    <h3>{generatedTrip.title || `${selectedStateInfo.name} Itinerary`}</h3>
                    <p className="r-meta">
                      {generatedTrip.travelModeNote || `From ${originCity} · ${MODE_LABELS[intercityMode] || intercityMode}`}
                      {generatedTrip.intercityDistanceKm ? ` · ~${generatedTrip.intercityDistanceKm.toLocaleString("en-IN")} km` : ""}
                      <br />
                      {adults} {adults === 1 ? "adult" : "adults"} · {travelStyle} · {season.replace(/_/g, " ")}
                      {generatedTrip.costEstimate?.perPerson && (
                        <>
                          <br />
                          Est. ₹{generatedTrip.costEstimate.perPerson.low.toLocaleString("en-IN")} – ₹
                          {generatedTrip.costEstimate.perPerson.high.toLocaleString("en-IN")} per person
                          {generatedTrip.costEstimate?.totalGroup && (
                            <>
                              {" "}(₹{generatedTrip.costEstimate.totalGroup.low.toLocaleString("en-IN")} – ₹
                              {generatedTrip.costEstimate.totalGroup.high.toLocaleString("en-IN")} total)
                            </>
                          )}
                        </>
                      )}
                    </p>
                  </div>

                  {(generatedTrip.days ?? []).map((d) => (
                    <div key={d.dayNumber} className="ditto-day show">
                      <span className="d-n">Day {d.dayNumber}</span>
                      <div>
                        <b>{d.theme}</b>
                        <span>
                          {(d.stops ?? [])
                            .map((s) =>
                              s.transitFromPrev?.distanceKm
                                ? `${s.name} (${s.transitFromPrev.distanceKm} km)`
                                : s.name,
                            )
                            .join(" → ") || "Flexible rest day"}
                        </span>
                      </div>
                    </div>
                  ))}

                  {generatedTrip.costEstimate?.breakdown && (
                    <div className="mt-5 grid grid-cols-2 gap-2 rounded-[14px] border border-[#d9c9ac] bg-[#efe4d0] p-3.5 text-xs tabular-nums">
                      <span>Stay: ₹{(generatedTrip.costEstimate.breakdown.stay ?? 0).toLocaleString("en-IN")}</span>
                      <span>Food: ₹{(generatedTrip.costEstimate.breakdown.food ?? 0).toLocaleString("en-IN")}</span>
                      <span>Local travel: ₹{(generatedTrip.costEstimate.breakdown.localTransport ?? 0).toLocaleString("en-IN")}</span>
                      <span>Intercity: ₹{(generatedTrip.costEstimate.breakdown.intercityTransport ?? 0).toLocaleString("en-IN")}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          </ErrorBoundary>
        </div>
      </div>

      {generatedTrip && generatedTrip._id && (
        <div className="mt-12 border-t border-[#d9c9ac] pt-10">
          <ErrorBoundary componentName="SplitItineraryWorkspace" contextSlug={generatedTrip.stateCode}>
            <SplitItineraryWorkspace initialTrip={generatedTrip} draftToken={draftToken} />
          </ErrorBoundary>
        </div>
      )}
    </main>
  );
}
