"use client";

import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { haversineKm } from "@bharatyatra/shared";
import { LocateFixed, MapPin, RotateCcw, Search } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";
import { formatPlaceName, formatPlaceType, formatSlugTitle } from "@/lib/format";
import { IndiaMapLibre } from "@/components/map/IndiaMapLibre";
import { PlaceCardImage } from "@/components/places/PlaceCardImage";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const INDIAN_CITY_DIRECTORY = [
  { name: "Bengaluru", aliases: ["bangalore", "bengal", "blr"], state: "KA", coords: [77.5946, 12.9716] },
  { name: "New Delhi", aliases: ["delhi", "ncr", "del"], state: "DL", coords: [77.209, 28.6139] },
  { name: "Mumbai", aliases: ["bombay", "bom"], state: "MH", coords: [72.8777, 19.076] },
  { name: "Chennai", aliases: ["madras", "maa"], state: "TN", coords: [80.2707, 13.0827] },
  { name: "Kolkata", aliases: ["calcutta", "ccu"], state: "WB", coords: [88.3639, 22.5726] },
  { name: "Hyderabad", aliases: ["hyd"], state: "TS", coords: [78.4867, 17.385] },
  { name: "Jaipur", aliases: ["pink city"], state: "RJ", coords: [75.7873, 26.9124] },
  { name: "Pune", aliases: ["poona"], state: "MH", coords: [73.8567, 18.5204] },
  { name: "Ahmedabad", aliases: ["amdavad"], state: "GJ", coords: [72.5714, 23.0225] },
  { name: "Kochi", aliases: ["cochin", "ernakulam"], state: "KL", coords: [76.2673, 9.9312] },
  { name: "Mysuru", aliases: ["mysore"], state: "KA", coords: [76.6394, 12.2958] },
  { name: "Coimbatore", aliases: ["kovai"], state: "TN", coords: [76.9558, 11.0168] },
  { name: "Madurai", aliases: [], state: "TN", coords: [78.1198, 9.9252] },
  { name: "Chandigarh", aliases: [], state: "CH", coords: [76.7794, 30.7333] },
  { name: "Amritsar", aliases: [], state: "PB", coords: [74.8723, 31.634] },
  { name: "Lucknow", aliases: [], state: "UP", coords: [80.9462, 26.8467] },
  { name: "Varanasi", aliases: ["banaras", "kashi"], state: "UP", coords: [82.9739, 25.3176] },
  { name: "Agra", aliases: [], state: "UP", coords: [78.0081, 27.1767] },
  { name: "Udaipur", aliases: [], state: "RJ", coords: [73.7125, 24.5854] },
  { name: "Jodhpur", aliases: [], state: "RJ", coords: [73.0243, 26.2389] },
  { name: "Shimla", aliases: [], state: "HP", coords: [77.1734, 31.1048] },
  { name: "Dehradun", aliases: [], state: "UK", coords: [78.0322, 30.3165] },
  { name: "Guwahati", aliases: [], state: "AS", coords: [91.7362, 26.1445] },
  { name: "Shillong", aliases: [], state: "ML", coords: [91.8933, 25.5788] },
  { name: "Bhopal", aliases: [], state: "MP", coords: [77.4126, 23.2599] },
  { name: "Indore", aliases: [], state: "MP", coords: [75.8577, 22.7196] },
  { name: "Bhubaneswar", aliases: [], state: "OD", coords: [85.8245, 20.2961] },
  { name: "Panaji", aliases: ["panjim", "goa"], state: "GA", coords: [73.8278, 15.4909] },
  { name: "Thiruvananthapuram", aliases: ["trivandrum"], state: "KL", coords: [76.9366, 8.5241] },
  { name: "Leh", aliases: ["ladakh"], state: "LA", coords: [77.5771, 34.1526] },
  { name: "Srinagar", aliases: ["kashmir"], state: "JK", coords: [74.7973, 34.0837] },
  { name: "Daman", aliases: ["diu", "silvassa"], state: "DH", coords: [72.8328, 20.3974] },
];

const WEEKEND_FALLBACK_DESTINATIONS = [
  { slug: "mysuru-palace", name: "Mysore Palace & Chamundi Hills", stateCode: "KA", districtSlug: "mysuru", type: "heritage", coords: [76.6552, 12.3052], highlights: ["Royal Wodeyar architecture", "Evening illumination", "Devaraja Market"] },
  { slug: "coorg-madikeri", name: "Coorg (Madikeri) Coffee Hills", stateCode: "KA", districtSlug: "kodagu", type: "hill_station", coords: [75.7382, 12.4244], highlights: ["Coffee estates", "Abbey Falls", "Raja's Seat sunset"] },
  { slug: "hampi-vijayanagara", name: "Hampi Ruins & Tungabhadra", stateCode: "KA", districtSlug: "vijayanagara", type: "heritage", coords: [76.46, 15.335], highlights: ["Vittala Stone Chariot", "Coracle ride", "Matanga Hill"] },
  { slug: "ooty-nilgiris", name: "Ooty & Nilgiri Tea Slopes", stateCode: "TN", districtSlug: "nilgiris", type: "hill_station", coords: [76.695, 11.4102], highlights: ["Mountain railway", "Botanical Gardens", "Doddabetta Peak"] },
  { slug: "munnar-tea-hills", name: "Munnar Tea Gardens", stateCode: "KL", districtSlug: "idukki", type: "hill_station", coords: [77.0595, 10.0889], highlights: ["Misty ridges", "Eravikulam Park", "Tea estates"] },
  { slug: "alleppey-backwaters", name: "Alleppey Backwaters", stateCode: "KL", districtSlug: "alappuzha", type: "nature", coords: [76.3388, 9.4981], highlights: ["Houseboat drift", "Palm canals", "Sunrise kayaking"] },
  { slug: "jaipur-hawa-mahal", name: "Jaipur Heritage Circuit", stateCode: "RJ", districtSlug: "jaipur", type: "fort_palace", coords: [75.8267, 26.9239], highlights: ["Hawa Mahal", "Amber Fort", "Johari Bazaar"] },
  { slug: "taj-mahal-agra", name: "Taj Mahal & Agra Fort", stateCode: "UP", districtSlug: "agra", type: "heritage", coords: [78.0421, 27.1751], highlights: ["Marble dawn light", "Agra Fort", "Mehtab Bagh"] },
  { slug: "shimla-ridge", name: "Shimla & Kufri Ridge", stateCode: "HP", districtSlug: "shimla", type: "hill_station", coords: [77.1734, 31.1048], highlights: ["Mall Road", "Jakhoo Temple", "Deodar trails"] },
  { slug: "amritsar-golden-temple", name: "Golden Temple, Amritsar", stateCode: "PB", districtSlug: "amritsar", type: "temple_pilgrimage", coords: [74.8765, 31.62], highlights: ["Harmandir Sahib", "Community langar", "Jallianwala Bagh"] },
  { slug: "varanasi-ghats", name: "Varanasi Ghats & Sarnath", stateCode: "UP", districtSlug: "varanasi", type: "temple_pilgrimage", coords: [83.0104, 25.3068], highlights: ["Sunrise boat ride", "Evening Ganga Aarti", "Sarnath Stupa"] },
  { slug: "goa-coast", name: "Goa Heritage & Coast", stateCode: "GA", districtSlug: "north-goa", type: "beach", coords: [73.8278, 15.4909], highlights: ["Fontainhas lanes", "Southern coves", "Coastal spice farms"] },
  { slug: "lonavala-khandala", name: "Lonavala & Bhaja Caves", stateCode: "MH", districtSlug: "pune", type: "hill_station", coords: [73.4072, 18.7557], highlights: ["Sahyadri viewpoints", "Ancient Buddhist caves", "Monsoon falls"] },
  { slug: "daman-fort", name: "Daman Coastal Forts", stateCode: "DH", districtSlug: "daman", type: "fort_palace", coords: [72.8328, 20.3974], highlights: ["Moti Daman Fort", "Devka shoreline", "Portuguese churches"] },
  { slug: "shillong-cherrapunji", name: "Shillong & Cherrapunji", stateCode: "ML", districtSlug: "east-khasi-hills", type: "waterfall", coords: [91.732, 25.2702], highlights: ["Nohkalikai Falls", "Living root bridges", "Khasi hills"] },
];

function matchCitySuggestions(input) {
  const needle = input.trim().toLowerCase();
  if (!needle) return INDIAN_CITY_DIRECTORY.slice(0, 8);
  return INDIAN_CITY_DIRECTORY.filter(
    (c) =>
      c.name.toLowerCase().includes(needle) ||
      c.state.toLowerCase() === needle ||
      c.aliases.some((a) => a.includes(needle)),
  ).slice(0, 8);
}

function resolveKnownCity(input) {
  const needle = input.trim().toLowerCase();
  if (!needle) return null;
  return (
    INDIAN_CITY_DIRECTORY.find(
      (c) =>
        c.name.toLowerCase() === needle ||
        c.aliases.some((a) => a === needle),
    ) ||
    INDIAN_CITY_DIRECTORY.find(
      (c) =>
        c.name.toLowerCase().startsWith(needle) ||
        c.aliases.some((a) => a.startsWith(needle)),
    ) ||
    null
  );
}

function estimateDriveHours(distanceKm) {
  return Math.max(0.5, Number((distanceKm / 52).toFixed(1)));
}

function estimateWeekendCostInr(distanceKm) {
  const fuelAndToll = Math.round(distanceKm * 2 * 6.5);
  const stayAndFood = 4800;
  return stayAndFood + fuelAndToll;
}

export default function TripsFromMyCityPage() {
  const [cityInput, setCityInput] = useState("Bengaluru");
  const [city, setCity] = useState("Bengaluru");
  const [resolvedCoords, setResolvedCoords] = useState([77.5946, 12.9716]);
  const [gpsStatus, setGpsStatus] = useState("");
  const [distance, setDistance] = useState(350);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const blurTimerRef = useRef(null);

  const suggestions = useMemo(() => matchCitySuggestions(cityInput), [cityInput]);

  const { data, isFetching, isError, refetch } = useQuery({
    queryKey: ["from-my-city", city, resolvedCoords, distance],
    queryFn: async () => {
      const params = new URLSearchParams({
        originCity: city,
        maxDistanceKm: String(distance),
      });
      if (resolvedCoords && resolvedCoords.length === 2) {
        params.set("lng", String(resolvedCoords[0]));
        params.set("lat", String(resolvedCoords[1]));
      }
      try {
        const res = await apiFetch(`/trips/from-my-city?${params.toString()}`);
        if (res && Array.isArray(res.nearbyPlaces)) {
          return res;
        }
        throw new Error("Unexpected response");
      } catch {
        // Deterministic client fallback within maxDistanceKm
        const origin = resolvedCoords || [77.5946, 12.9716];
        const fallbackPlaces = WEEKEND_FALLBACK_DESTINATIONS.map((d) => {
          const km = Math.round(haversineKm(origin[1], origin[0], d.coords[1], d.coords[0]) * 1.28);
          return {
            _id: d.slug,
            slug: d.slug,
            name: { en: d.name },
            stateCode: d.stateCode,
            districtSlug: d.districtSlug,
            type: d.type,
            location: { type: "Point", coordinates: d.coords },
            distanceKm: km,
            highlights: d.highlights,
            photos: [],
          };
        })
          .filter((d) => d.distanceKm <= distance)
          .sort((a, b) => a.distanceKm - b.distanceKm);

        return {
          originCity: city,
          originCoordinates: origin,
          maxDistanceKm: distance,
          nearbyPlaces: fallbackPlaces,
          nearbyDestinations: [],
          curatedTrips: [],
          isFallback: true,
        };
      }
    },
  });

  const handleSelectCity = (item) => {
    window.clearTimeout(blurTimerRef.current);
    setCityInput(item.name);
    setCity(item.name);
    setResolvedCoords(item.coords);
    setGpsStatus(`Coordinates resolved: ${item.coords[1].toFixed(2)}°N, ${item.coords[0].toFixed(2)}°E`);
    setShowSuggestions(false);
  };

  const handleSearch = (e) => {
    if (e) e.preventDefault();
    const cleaned = cityInput.trim();
    if (!cleaned) return;
    const match = resolveKnownCity(cleaned);
    if (match) {
      setCityInput(match.name);
      setCity(match.name);
      setResolvedCoords(match.coords);
      setGpsStatus(`Resolved to ${match.name}, ${match.state}`);
    } else {
      setCity(cleaned);
      setResolvedCoords(null);
      setGpsStatus("");
    }
    setShowSuggestions(false);
  };

  const handleUseGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus("Geolocation is unavailable in this browser.");
      return;
    }
    setGpsStatus("Detecting your location…");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = [
          Number(pos.coords.longitude.toFixed(4)),
          Number(pos.coords.latitude.toFixed(4)),
        ];
        setResolvedCoords(coords);
        setCityInput("Current GPS Location");
        setCity("Current GPS Location");
        setGpsStatus(`Using your current coordinates (${coords[1]}°N, ${coords[0]}°E).`);
      },
      () => {
        setGpsStatus("Location permission declined. Type your city below.");
      },
    );
  };

  const nearbyPlaces = useMemo(() => {
    const raw = Array.isArray(data?.nearbyPlaces) ? data.nearbyPlaces : [];
    return raw
      .filter((p) => Number(p.distanceKm ?? 0) <= distance)
      .sort((a, b) => Number(a.distanceKm ?? 0) - Number(b.distanceKm ?? 0));
  }, [data, distance]);

  return (
    <main className="space-y-10 bg-[var(--cream)] px-[var(--edge)] py-[clamp(48px,7vh,90px)] text-[var(--ink)]">
      <div className="ditto-sec-head border-b border-[#d9c9ac] pb-10">
        <p className="kicker">Weekend Escapes</p>
        <h1 className="col-span-12 font-serif text-[clamp(42px,6vw,84px)] font-light leading-[1.02] md:col-span-8">
          Trips from <em>your city</em>
        </h1>
        <p className="col-span-12 font-light leading-[1.7] text-[var(--ink-soft)] md:col-span-4">
          Enter any Indian city or town to map nearby tourist places, drive times, and weekend INR estimates.
        </p>
      </div>

      <Card className="overflow-visible">
        <CardContent className="p-5">
          <form onSubmit={handleSearch} className="grid gap-4 md:grid-cols-3">
            <div className="relative">
              <label htmlFor="from-city-input" className="text-xs font-bold">
                Your Native Place / City / Town
              </label>
              <div className="relative mt-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-soft)]"
                  aria-hidden="true"
                />
                <input
                  id="from-city-input"
                  value={cityInput}
                  autoComplete="off"
                  onFocus={() => setShowSuggestions(true)}
                  onBlur={() => {
                    blurTimerRef.current = window.setTimeout(() => setShowSuggestions(false), 180);
                  }}
                  onChange={(e) => {
                    setCityInput(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder="e.g. Bengaluru, Madurai, Jaipur, Kochi"
                  className="flex h-10 w-full rounded-md border border-[#c9b48d] bg-white pl-9 pr-3 text-sm text-[var(--ink)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
                />
              </div>

              {showSuggestions && suggestions.length > 0 && (
                <ul
                  role="listbox"
                  aria-label="Matching Indian cities"
                  className="absolute left-0 right-0 top-full z-50 mt-1 max-h-60 overflow-y-auto rounded-lg border border-[#c9b48d] bg-[#f7f0e3] p-1 shadow-xl"
                >
                  {suggestions.map((item) => (
                    <li key={`${item.name}-${item.state}`}>
                      <button
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          handleSelectCity(item);
                        }}
                        className="flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm text-[#211a13] hover:bg-[#efe4d0]"
                      >
                        <span>{item.name}</span>
                        <span className="text-xs uppercase tracking-[0.12em] text-[#8f3d1a]">
                          {item.state}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <button
                type="button"
                onClick={handleUseGps}
                className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[var(--copper-deep)] hover:underline"
              >
                <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Use my GPS</span>
              </button>
              {gpsStatus && <p className="mt-1 text-xs text-[var(--ink-soft)]">{gpsStatus}</p>}
            </div>

            <div>
              <label htmlFor="from-city-distance" className="text-xs font-bold">
                Max Distance: {distance} km
              </label>
              <input
                id="from-city-distance"
                type="range"
                min={100}
                max={1000}
                step={50}
                value={distance}
                onChange={(e) => setDistance(Number(e.target.value))}
                className="mt-3 w-full cursor-pointer accent-primary"
              />
            </div>

            <div className="flex items-end">
              <Button type="submit" variant="saffron" className="w-full" disabled={isFetching}>
                {isFetching ? "Searching..." : "Find Weekend Trips"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {isError && (
        <div role="alert" className="rounded-[18px] border border-[#d3bf98] bg-[var(--cream-2)] p-6 text-sm">
          <p>Could not load weekend trips right now.</p>
          <button
            type="button"
            onClick={() => refetch()}
            className="mt-3 inline-flex items-center gap-1.5 font-medium text-[var(--copper-deep)] underline"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Retry search
          </button>
        </div>
      )}

      {data && (
        <div className="space-y-10">
          {data.originCoordinates && (
            <ErrorBoundary componentName="FromCityMap" contextSlug={city}>
              <div className="overflow-hidden rounded-[24px] border border-[#d9c9ac]">
                <IndiaMapLibre
                  places={nearbyPlaces}
                  center={data.originCoordinates}
                  zoom={distance <= 300 ? 7.2 : 6.2}
                  heightClass="h-[380px]"
                />
              </div>
            </ErrorBoundary>
          )}

          {nearbyPlaces.length === 0 ? (
            <div className="rounded-[20px] border border-[#ddcdaa] bg-[var(--cream-2)] p-8 text-center">
              <p className="font-serif text-2xl font-normal text-[var(--ink)]">
                No weekend trips found within {distance} km of {data.originCity}.
              </p>
              <p className="mt-2 text-sm text-[var(--ink-soft)]">
                Try increasing your max distance slider or picking a different starting city.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-3">
                <Button
                  type="button"
                  variant="saffron"
                  onClick={() => setDistance((d) => Math.min(1000, Math.max(600, d + 250)))}
                >
                  Expand radius to {Math.min(1000, Math.max(600, distance + 250))} km
                </Button>
                <Button type="button" variant="outline" onClick={() => refetch()}>
                  Retry
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <h2 className="font-serif text-3xl font-light text-[var(--ink)]">
                Weekend Trips within {data.maxDistanceKm} km of {data.originCity} ({nearbyPlaces.length})
              </h2>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {nearbyPlaces.map((p) => {
                  const thumb = p.photos?.[0]?.url;
                  const distKm = Number(p.distanceKm ?? 0);
                  const driveHrs = estimateDriveHours(distKm);
                  const estCost = estimateWeekendCostInr(distKm);
                  const placeName = formatPlaceName(p.name?.en || p.slug);
                  return (
                    <Link
                      key={p._id || p.slug}
                      href={data.isFallback ? `/planner?state=${p.stateCode}` : `/places/${p.slug}`}
                      className="group block overflow-hidden rounded-[20px] border border-[#ddcdaa] bg-[var(--cream-2)] transition-colors hover:border-[var(--copper)]"
                    >
                      <div className="aspect-[16/10] w-full overflow-hidden border-b border-[#ddcdaa]">
                        <PlaceCardImage
                          src={thumb}
                          placeName={placeName}
                          fallbackLabel={formatSlugTitle(p.districtSlug || p.stateCode)}
                          alt={`${placeName}, ${p.stateCode}`}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                      </div>
                      <div className="p-4">
                        <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-[0.16em] text-[var(--copper-deep)]">
                          <span>
                            {formatPlaceType(p.type)} · {p.stateCode}
                          </span>
                          <span className="tabular-nums">~{distKm} km</span>
                        </div>
                        <h3 className="mt-1.5 font-serif text-2xl font-normal text-[var(--ink)]">
                          {placeName}
                        </h3>
                        <p className="mt-1 text-xs tabular-nums text-[var(--ink-soft)]">
                          ~{driveHrs} hrs drive · Est. ₹{estCost.toLocaleString("en-IN")} weekend (2 adults)
                        </p>
                        {Array.isArray(p.highlights) && p.highlights.length > 0 && (
                          <p className="mt-2 line-clamp-1 text-xs text-[var(--ink-soft)]">
                            {p.highlights.join(" · ")}
                          </p>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {(data.nearbyDestinations?.length > 0 || data.curatedTrips?.length > 0) && (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="space-y-3">
                <h2 className="text-lg font-bold">
                  Nearby Districts from {data.originCity} ({data.nearbyDestinations?.length ?? 0})
                </h2>
                <div className="grid gap-2.5">
                  {(data.nearbyDestinations ?? []).slice(0, 12).map((d) => (
                    <Card key={d._id}>
                      <CardContent className="flex items-center justify-between gap-2 p-3.5 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-bold">{d.name?.en}</p>
                          <p className="flex items-center gap-1 text-xs text-muted-foreground">
                            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                            <span>
                              {d.stateCode}, {d.cityTier}
                            </span>
                          </p>
                        </div>
                        <Badge variant="outline" className="tabular-nums">
                          ~{d.distanceKm} km
                        </Badge>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <h2 className="text-lg font-bold">
                  Curated Circuits Nearby ({data.curatedTrips?.length ?? 0})
                </h2>
                <div className="grid gap-2.5">
                  {(data.curatedTrips ?? []).map((t) => (
                    <Link
                      key={t._id}
                      href={`/trips/${t.slug}`}
                      className="block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Card className="transition-colors duration-150 hover:bg-surface-muted">
                        <CardContent className="p-4">
                          <Badge variant="tier1">{t.stateName}</Badge>
                          <p className="mt-1.5 font-bold">{t.title}</p>
                          <p className="text-xs text-muted-foreground">
                            {(t.durationBucket || "weekend").replace(/_/g, " ")}
                          </p>
                        </CardContent>
                      </Card>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
