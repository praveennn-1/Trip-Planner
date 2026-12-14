import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Curated India Trips (Half-Day to 30-Day Circuits)",
  description:
    "Ready-made DB-grounded trips across all 28 states and 8 union territories with transparent INR budgets.",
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
      <div>
        <h1 className="text-3xl font-bold">Curated Trips Across Every State & UT</h1>
        <p className="mt-2 text-sm text-text-secondary">
          Half-day to 30-day circuits grounded in verified Indian places with transparent INR
          LOW–HIGH budgets.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((trip) => (
          <Link key={trip._id} href={`/trips/${trip.slug}`}>
            <Card className="h-full transition hover:border-brand-saffron">
              <CardContent className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="tier1">{trip.stateName}</Badge>
                  <Badge variant="outline">
                    {trip.durationBucket.replace(/_/g, " ")} · {trip.theme.replace(/_/g, " ")}
                  </Badge>
                </div>
                <h2 className="mt-3 text-lg font-bold">{trip.title}</h2>
                <p className="mt-1.5 line-clamp-2 text-xs text-text-secondary">{trip.summary}</p>
                <p className="mt-3 text-sm font-bold tabular-nums text-brand-teal">
                  ₹{trip.costEstimate.perPerson.low.toLocaleString("en-IN")} – ₹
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
