import { normalizeStateCode } from "@bharatyatra/shared";
import { apiFetch } from "@/lib/api";
import { getStatesResponse, searchPlacesStatic } from "@/lib/staticDataset";
import { HomeExplorer } from "@/components/home/HomeExplorer";

export const dynamic = "force-dynamic";

export default async function HomePage({ searchParams }) {
  const sp = (await searchParams) || {};
  const initialStateCode = normalizeStateCode(sp.state || sp.stateCode || "");
  const initialQuery = typeof sp.q === "string" ? sp.q.trim() : "";

  let states = [];
  let totalDistricts = 0;
  let places = [];
  let totalPlaces = 0;

  const hasExternalBackend = Boolean(
    process.env.INTERNAL_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL,
  );

  try {
    let statesRes;
    let placesRes;
    if (hasExternalBackend) {
      const placesParams = new URLSearchParams({ limit: initialStateCode ? "300" : "24" });
      if (initialStateCode) placesParams.set("stateCode", initialStateCode);
      if (initialQuery) placesParams.set("q", initialQuery);
      [statesRes, placesRes] = await Promise.all([
        apiFetch("/geo/states", { cache: "no-store" }),
        apiFetch(`/places?${placesParams.toString()}`, { cache: "no-store" }),
      ]);
    } else {
      statesRes = getStatesResponse();
      placesRes = searchPlacesStatic({
        limit: initialStateCode ? 300 : 24,
        stateCode: initialStateCode || undefined,
        q: initialQuery || undefined,
      });
    }
    states = Array.isArray(statesRes?.items) ? statesRes.items : [];
    totalDistricts = statesRes?.totalActiveDistricts ?? 0;
    places = Array.isArray(placesRes?.items) ? placesRes.items : [];
    totalPlaces = placesRes?.total ?? places.length;
  } catch {
    // Graceful fallback if dataset is temporarily unavailable
  }

  return (
    <main>
      <HomeExplorer
        initialStates={states}
        initialPlaces={places}
        initialTotal={totalPlaces}
        initialStateCode={initialStateCode}
        initialQuery={initialQuery}
        totalDistricts={totalDistricts}
      />
    </main>
  );
}
