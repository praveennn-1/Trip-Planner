"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { LocateFixed } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { IndiaMapLibre } from "@/components/map/IndiaMapLibre";

const CITIES = [
  "New Delhi",
  "Mumbai",
  "Bengaluru",
  "Chennai",
  "Kolkata",
  "Hyderabad",
  "Jaipur",
  "Ahmedabad",
  "Pune",
  "Kochi",
  "Chandigarh",
  "Lucknow",
  "Guwahati",
  "Bhopal",
  "Bhubaneswar",
  "Varanasi",
];

export function OriginExpenseCalculator({ slug, placeName }) {
  const [originInput, setOriginInput] = useState("New Delhi");
  const [originCity, setOriginCity] = useState("New Delhi");
  const [gpsCoords, setGpsCoords] = useState(null);
  const [gpsStatus, setGpsStatus] = useState("");
  const [travelers, setTravelers] = useState(2);
  const [days, setDays] = useState(2);
  const [tier, setTier] = useState("mid");

  const { data, isFetching } = useQuery({
    queryKey: ["place-travel-estimate", slug, originCity, gpsCoords, travelers, days, tier],
    queryFn: async () => {
      const params = new URLSearchParams({
        originCity,
        travelers: String(travelers),
        days: String(days),
        tier,
      });
      if (gpsCoords) {
        params.set("lat", String(gpsCoords.lat));
        params.set("lng", String(gpsCoords.lng));
      }
      return apiFetch(`/places/${slug}/travel-estimate?${params.toString()}`);
    },
  });

  const applyOrigin = () => {
    const val = originInput.trim();
    if (!val) return;
    setGpsCoords(null);
    setGpsStatus("");
    setOriginCity(val);
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus("Geolocation is unavailable in this browser.");
      return;
    }
    setGpsStatus("Detecting your location…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
        });
        setOriginInput("Current GPS Location");
        setOriginCity("Current GPS Location");
        setGpsStatus("Using your current coordinates.");
      },
      () => {
        setGpsStatus("Location permission declined. Enter your native place below.");
      },
    );
  };

  const mapPoints =
    data?.originCoordinates && data?.destCoordinates
      ? [
          {
            slug: "origin-native-place",
            name: { en: `Start: ${data.originCity}` },
            type: "city",
            stateCode: "IN",
            location: { type: "Point", coordinates: data.originCoordinates },
            verificationTier: "tier1_verified",
          },
          {
            slug,
            name: { en: placeName },
            type: "heritage",
            stateCode: "IN",
            location: { type: "Point", coordinates: data.destCoordinates },
            verificationTier: "tier1_verified",
          },
        ]
      : [];

  return (
    <div className="space-y-6">
      <div className="grid gap-5 rounded-[20px] border border-[#ddcdaa] bg-[var(--cream-2)] p-6 md:grid-cols-12">
        <div className="space-y-4 md:col-span-5">
          <div>
            <label
              htmlFor="calc-origin"
              className="block text-xs font-medium uppercase tracking-[0.22em] text-[var(--copper-deep)]"
            >
              Your Native Place / Starting City
            </label>
            <div className="mt-2 flex items-center gap-2 border-b border-[#c9b48d] pb-2">
              <input
                id="calc-origin"
                list="indian-origin-cities"
                value={originInput}
                onChange={(e) => setOriginInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    applyOrigin();
                  }
                }}
                placeholder="e.g. Madurai, Kochi, Pollachi, Pune"
                className="w-full bg-transparent font-serif text-2xl text-[var(--ink)] placeholder:text-[var(--ink-soft)]/50 focus:outline-none"
              />
              <button
                type="button"
                onClick={applyOrigin}
                className="shrink-0 rounded-full bg-[var(--copper)] px-3.5 py-1 text-[11px] font-medium uppercase tracking-[0.14em] text-[#fdf6ea] hover:bg-[var(--copper-deep)]"
              >
                Update
              </button>
            </div>
            <datalist id="indian-origin-cities">
              {CITIES.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
            <button
              type="button"
              onClick={handleUseGps}
              className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#c9b48d] px-4 py-1.5 text-xs uppercase tracking-[0.16em] text-[var(--ink)] transition-colors hover:bg-[var(--ink)] hover:text-[var(--cream)]"
            >
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Use my GPS</span>
            </button>
            {gpsStatus && <p className="mt-1.5 text-xs text-[var(--ink-soft)]">{gpsStatus}</p>}
            {data && data.originMatched === false && (
              <p className="mt-1.5 text-xs text-[#9c411e]">
                Could not pinpoint &ldquo;{originCity}&rdquo; — showing estimate from New Delhi.
              </p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="calc-travelers"
                className="block text-xs uppercase tracking-[0.18em] text-[var(--copper-deep)]"
              >
                Travelers
              </label>
              <input
                id="calc-travelers"
                type="number"
                min={1}
                max={20}
                value={travelers}
                onChange={(e) => setTravelers(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1 w-full border-b border-[#c9b48d] bg-transparent pb-1.5 font-serif text-2xl text-[var(--ink)] focus:outline-none"
              />
            </div>
            <div>
              <label
                htmlFor="calc-days"
                className="block text-xs uppercase tracking-[0.18em] text-[var(--copper-deep)]"
              >
                Days
              </label>
              <input
                id="calc-days"
                type="number"
                min={1}
                max={15}
                value={days}
                onChange={(e) => setDays(Math.max(1, Number(e.target.value) || 1))}
                className="mt-1 w-full border-b border-[#c9b48d] bg-transparent pb-1.5 font-serif text-2xl text-[var(--ink)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <span className="block text-xs uppercase tracking-[0.18em] text-[var(--copper-deep)]">
              Comfort Tier
            </span>
            <div className="mt-2 flex flex-wrap gap-2">
              {[
                { id: "budget", label: "Budget" },
                { id: "mid", label: "Mid-Range" },
                { id: "luxury", label: "Luxury" },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTier(opt.id)}
                  className={`rounded-full border px-4 py-1.5 text-xs uppercase tracking-[0.14em] transition-colors ${
                    tier === opt.id
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--cream)]"
                      : "border-[#c9b48d] text-[var(--ink)] hover:border-[var(--copper)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4 border-t border-[#d3bf98] pt-5 md:col-span-7 md:border-l md:border-t-0 md:pl-6 md:pt-0">
          {isFetching && !data ? (
            <p className="text-sm text-[var(--ink-soft)]">Calculating road distance and INR budget…</p>
          ) : data ? (
            <>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#d3bf98] pb-4">
                <div>
                  <p className="text-xs uppercase tracking-[0.2em] text-[var(--copper-deep)]">
                    {data.originCity} → {placeName}
                  </p>
                  <p className="mt-1 font-serif text-3xl font-normal text-[var(--ink)]">
                    ~{data.roadDistanceKm.toLocaleString("en-IN")} km · {data.estimatedRoadHours} hrs
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-xs uppercase tracking-[0.18em] text-[var(--ink-soft)]">
                    Total Estimate ({travelers} travelers, {days}d)
                  </p>
                  <p className="font-serif text-3xl font-normal tabular-nums text-[var(--copper-deep)]">
                    ₹{data.breakdown.totalEstimatedInr.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              <div className="grid gap-2.5 text-sm text-[var(--ink-soft)]">
                <p>
                  <strong className="text-[var(--ink)]">By Air:</strong> {data.connectivity.air}
                </p>
                <p>
                  <strong className="text-[var(--ink)]">By Rail:</strong> {data.connectivity.rail}
                </p>
                <p>
                  <strong className="text-[var(--ink)]">By Road:</strong> {data.connectivity.road}
                </p>
              </div>

              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <div className="rounded-[14px] border border-[#ddcdaa] bg-[var(--cream)] p-3.5 text-xs">
                  <p className="uppercase tracking-[0.16em] text-[var(--ink-soft)]">
                    Intercity Travel
                  </p>
                  <p className="mt-1 font-serif text-xl tabular-nums text-[var(--ink)]">
                    ₹{data.breakdown.intercityTransportInr.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="rounded-[14px] border border-[#ddcdaa] bg-[var(--cream)] p-3.5 text-xs">
                  <p className="uppercase tracking-[0.16em] text-[var(--ink-soft)]">
                    Stay ({days} nights)
                  </p>
                  <p className="mt-1 font-serif text-xl tabular-nums text-[var(--ink)]">
                    ₹{data.breakdown.stayInr.toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="rounded-[14px] border border-[#ddcdaa] bg-[var(--cream)] p-3.5 text-xs">
                  <p className="uppercase tracking-[0.16em] text-[var(--ink-soft)]">
                    Local Transport &amp; Food
                  </p>
                  <p className="mt-1 font-serif text-xl tabular-nums text-[var(--ink)]">
                    ₹
                    {(
                      data.breakdown.localTransportInr + data.breakdown.foodInr
                    ).toLocaleString("en-IN")}
                  </p>
                </div>
                <div className="rounded-[14px] border border-[#ddcdaa] bg-[var(--cream)] p-3.5 text-xs">
                  <p className="uppercase tracking-[0.16em] text-[var(--ink-soft)]">
                    Entry Fees &amp; Per Person
                  </p>
                  <p className="mt-1 font-serif text-xl tabular-nums text-[var(--ink)]">
                    ₹{data.breakdown.entryFeesInr.toLocaleString("en-IN")} · ₹
                    {data.breakdown.perPersonTotalInr.toLocaleString("en-IN")}/pp
                  </p>
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>

      {mapPoints.length > 0 && (
        <div className="overflow-hidden rounded-[20px] border border-[#ddcdaa]">
          <IndiaMapLibre
            places={mapPoints}
            center={data.destCoordinates}
            zoom={5}
            heightClass="h-[300px]"
          />
        </div>
      )}
    </div>
  );
}
