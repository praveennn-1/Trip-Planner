import { normalizeStateCode } from "@bharatyatra/shared";
import { apiFetch } from "@/lib/api";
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

  try {
    const placesParams = new URLSearchParams({ limit: initialStateCode ? "300" : "24" });
    if (initialStateCode) placesParams.set("stateCode", initialStateCode);
    if (initialQuery) placesParams.set("q", initialQuery);

    const [statesRes, placesRes] = await Promise.all([
      apiFetch("/geo/states", { cache: "no-store" }),
      apiFetch(`/places?${placesParams.toString()}`, { cache: "no-store" }),
    ]);
    states = Array.isArray(statesRes?.items) ? statesRes.items : [];
    totalDistricts = statesRes?.totalActiveDistricts ?? 0;
    places = Array.isArray(placesRes?.items) ? placesRes.items : [];
    totalPlaces = placesRes?.total ?? places.length;
  } catch {
    // Graceful fallback during static build when API is offline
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
