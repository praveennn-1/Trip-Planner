import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Curated India Circuits (Half-Day to 30-Day Routes)",
  description:
    "Ready-to-follow itineraries across Indian states and union territories with transparent INR budget ranges.",
};

interface CuratedTripSummary {
  _id: string;
  slug: string;
  title: string;
  stateCode: string;
  stateName: string;
  durationBucket: string;
  daysCount: number;
  theme: string;
  summary: string;
  costEstimate: {
    totalGroup: { low: number; high: number };
    perPerson: { low: number; high: number };
  };
}

export default async function CuratedTripsPage() {
  let items: CuratedTripSummary[] = [];
  try {
    const res = await apiFetch<{ items: CuratedTripSummary[] }>("/trips/curated", {
      revalidate: 3600,
    });
    items = res.items;
  } catch {
    // Build-time fallback
  }

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8">
      <div className="border-b-2 border-rule pb-5">
        <h1 className="text-3xl font-bold tracking-tight">
          Curated Circuits Across Every State &amp; UT
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Half-day to 30-day itineraries built from verified destinations across India with
          transparent INR cost ranges.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((trip) => (
          <Link
            key={trip._id}
            href={`/trips/${trip.slug}`}
            className="block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Card className="h-full transition-colors duration-150 hover:bg-surface-muted">
              <CardContent className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="tier1">{trip.stateName}</Badge>
                  <Badge variant="outline">
                    {trip.durationBucket.replace(/_/g, " ")}, {trip.theme.replace(/_/g, " ")}
                  </Badge>
                </div>
                <h2 className="mt-3 text-lg font-bold">{trip.title}</h2>
                <p className="mt-1.5 line-clamp-2 text-xs text-muted-foreground">{trip.summary}</p>
                <p className="mt-3 text-sm font-bold tabular-nums text-link">
                  ₹{trip.costEstimate.perPerson.low.toLocaleString("en-IN")} to ₹
                  {trip.costEstimate.perPerson.high.toLocaleString("en-IN")} / person
                </p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </main>
  );
}
