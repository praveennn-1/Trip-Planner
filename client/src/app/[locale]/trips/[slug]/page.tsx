import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { CostBreakdownOutput } from "@bharatyatra/shared";
import { apiFetch } from "@/lib/api";
import { IndiaMapLibre } from "@/components/map/IndiaMapLibre";
import { CostBreakdownPanel } from "@/components/trips/CostBreakdownPanel";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const revalidate = 3600;

interface CuratedTripDetail {
  _id: string;
  slug: string;
  title: string;
  stateCode: string;
  stateName: string;
  durationBucket: string;
  daysCount: number;
  theme: string;
  summary: string;
  days: Array<{
    dayNumber: number;
    theme: string;
    stops: Array<{
      placeId: string;
      slug: string;
      name: string;
      type: string;
      coordinates: [number, number];
      verificationTier: string;
      transitFromPrev: { distanceKm: number; durationMinutes: number; source: string } | null;
    }>;
  }>;
  costEstimate: CostBreakdownOutput;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const { trip } = await apiFetch<{ trip: CuratedTripDetail }>(`/trips/curated/${slug}`, {
      revalidate: 3600,
    });
    return {
      title: trip.title,
      description: trip.summary,
      alternates: { canonical: `/trips/${trip.slug}` },
    };
  } catch {
    return { title: "Curated Trip" };
  }
}

export default async function CuratedTripDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let trip: CuratedTripDetail;
  try {
    const res = await apiFetch<{ trip: CuratedTripDetail }>(`/trips/curated/${slug}`, {
      revalidate: 3600,
    });
    trip = res.trip;
  } catch {
    notFound();
  }

  const pins = trip.days.flatMap((d) =>
    d.stops.map((s) => ({
      slug: s.slug,
      name: { en: s.name },
      type: s.type,
      stateCode: trip.stateCode,
      districtSlug: "",
      verificationTier: s.verificationTier,
      location: { coordinates: s.coordinates },
      dayNumber: d.dayNumber,
    })),
  );

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      <div className="wayfind-ink-band border-2 border-border p-6 md:p-8">
        <div className="flex flex-wrap gap-2 text-xs font-bold text-hero-accent">
          <span>{trip.stateName}</span>
          <span aria-hidden="true">|</span>
          <span>{trip.durationBucket.replace(/_/g, " ")}</span>
          <span aria-hidden="true">|</span>
          <span>{trip.theme.replace(/_/g, " ")}</span>
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-hero-muted">{trip.title}</h1>
        <p className="mt-2 max-w-3xl text-sm text-hero-foreground/90">{trip.summary}</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-6">
          {trip.days.map((d) => (
            <Card key={d.dayNumber}>
              <CardContent className="space-y-2 p-4">
                <h2 className="font-bold">
                  Day {d.dayNumber}: {d.theme}
                </h2>
                {d.stops.map((s) => (
                  <div
                    key={s.slug}
                    className="border-2 border-border bg-surface-muted p-3 text-sm"
                  >
                    {s.transitFromPrev && (
                      <p className="mb-1 text-[11px] tabular-nums text-muted-foreground">
                        Travel: {s.transitFromPrev.distanceKm} km (~
                        {s.transitFromPrev.durationMinutes} min)
                      </p>
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold">{s.name}</span>
                      <Badge variant="outline">{s.type.replace(/_/g, " ")}</Badge>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-6">
          <IndiaMapLibre
            places={pins}
            center={pins[0]?.location.coordinates ?? [78.9629, 21.5937]}
            zoom={6.5}
            showRouteLine
            heightClass="h-[360px]"
          />
          <CostBreakdownPanel cost={trip.costEstimate} />
        </div>
      </div>
    </main>
  );
}
