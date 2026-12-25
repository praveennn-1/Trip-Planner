"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { MapPin } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

export default function TripsFromMyCityPage() {
  const [city, setCity] = useState("Bengaluru");
  const [distance, setDistance] = useState(350);

  const { data, refetch, isFetching } = useQuery({
    queryKey: ["from-my-city", city, distance],
    queryFn: () =>
      apiFetch<{
        originCity: string;
        maxDistanceKm: number;
        nearbyDestinations: Array<{
          _id: string;
          stateCode: string;
          slug: string;
          name: { en: string };
          cityTier: string;
          distanceKm: number;
        }>;
        curatedTrips: Array<{
          _id: string;
          slug: string;
          title: string;
          stateName: string;
          durationBucket: string;
        }>;
      }>(`/trips/from-my-city?originCity=${encodeURIComponent(city)}&maxDistanceKm=${distance}`),
  });

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="border-b-2 border-rule pb-5">
        <h1 className="text-3xl font-bold tracking-tight">Trips From My City</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Discover weekend escapes and districts within your chosen driving or rail radius in India.
        </p>
      </div>

      <Card>
        <CardContent className="grid gap-4 p-5 md:grid-cols-3">
          <div>
            <label htmlFor="from-city-input" className="text-xs font-bold">
              Your Indian City or District
            </label>
            <Input
              id="from-city-input"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Bengaluru, Chennai, Jaipur, Mumbai"
              className="mt-1"
            />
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
            <Button type="button" variant="saffron" onClick={() => refetch()} className="w-full">
              {isFetching ? "Searching..." : "Find Weekend Trips"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {data && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            <h2 className="text-lg font-bold">
              Nearby Districts from {data.originCity} ({data.nearbyDestinations.length})
            </h2>
            <div className="grid gap-2.5">
              {data.nearbyDestinations.slice(0, 12).map((d) => (
                <Card key={d._id}>
                  <CardContent className="flex items-center justify-between gap-2 p-3.5 text-sm">
                    <div className="min-w-0">
                      <p className="truncate font-bold">{d.name.en}</p>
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
              Curated Circuits Nearby ({data.curatedTrips.length})
            </h2>
            <div className="grid gap-2.5">
              {data.curatedTrips.map((t) => (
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
                        {t.durationBucket.replace(/_/g, " ")}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
