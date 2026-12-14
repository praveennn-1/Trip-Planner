import { notFound } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { SplitItineraryWorkspace, type TripView } from "@/components/trips/SplitItineraryWorkspace";

export default async function SharedTripPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let trip: TripView;
  try {
    const res = await apiFetch<{ trip: TripView }>(`/trips/share/${slug}`);
    trip = res.trip;
  } catch {
    notFound();
  }

  return (
    <main className="mx-auto max-w-7xl px-4 py-8">
      <SplitItineraryWorkspace initialTrip={trip} />
    </main>
  );
}
