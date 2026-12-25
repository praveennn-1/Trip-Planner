import { apiFetch, type PlaceItem, type StateUtItem } from "@/lib/api";
import { HomeExplorer } from "@/components/home/HomeExplorer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  let states: StateUtItem[] = [];
  let totalDistricts = 0;
  let places: PlaceItem[] = [];

  try {
    const [statesRes, placesRes] = await Promise.all([
      apiFetch<{
        totalStatesAndUts: number;
        totalActiveDistricts: number;
        items: StateUtItem[];
      }>("/geo/states", { cache: "no-store" }),
      apiFetch<{ total: number; items: PlaceItem[] }>("/places?limit=24", {
        cache: "no-store",
      }),
    ]);
    states = statesRes.items;
    totalDistricts = statesRes.totalActiveDistricts;
    places = placesRes.items;
  } catch {
    // Graceful fallback during static build when API is offline
  }

  return (
    <main>
      <HomeExplorer
        initialStates={states}
        initialPlaces={places}
        totalDistricts={totalDistricts}
      />
    </main>
  );
}
