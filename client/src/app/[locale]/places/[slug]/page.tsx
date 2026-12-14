import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CloudSun } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { apiFetch, type PlaceItem } from "@/lib/api";
import { PlaceKeyNotesCard } from "@/components/places/PlaceKeyNotesCard";
import { PlaceCommunityPanel } from "@/components/places/PlaceCommunityPanel";
import { IndiaMapLibre } from "@/components/map/IndiaMapLibre";
import { Card, CardContent } from "@/components/ui/card";

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const { place } = await apiFetch<{ place: PlaceItem }>(`/places/${slug}`, {
      revalidate: 3600,
    });
    return {
      title: `${place.name.en} (${place.stateCode}) — Key Notes & INR Guide`,
      description:
        place.keyNotes.description.value ||
        `Verified travel notes, coordinates, and INR budget guide for ${place.name.en}.`,
      alternates: { canonical: `/places/${place.slug}` },
    };
  } catch {
    return { title: "Place Guide" };
  }
}

export default async function PlaceDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let place: PlaceItem;
  let weather: {
    source: string;
    days: Array<{ date: string; tempMaxC: number; tempMinC: number; precipitationMm: number }>;
  } = { source: "Open-Meteo", days: [] };

  try {
    const res = await apiFetch<{ place: PlaceItem }>(`/places/${slug}`, {
      revalidate: 3600,
    });
    place = res.place;
    weather = await apiFetch<typeof weather>(`/places/${slug}/weather`, {
      revalidate: 3600,
    }).catch(() => weather);
  } catch {
    notFound();
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristAttraction",
    name: place.name.en,
    description: place.keyNotes.description.value ?? undefined,
    geo: {
      "@type": "GeoCoordinates",
      latitude: place.location.coordinates[1],
      longitude: place.location.coordinates[0],
    },
  };

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <div className="flex items-center gap-2 text-xs text-text-secondary">
        <Link href="/states" className="hover:underline">India</Link>
        <span>/</span>
        <span>{place.stateCode}</span>
        <span>/</span>
        <span>{place.districtSlug}</span>
        <span>/</span>
        <span className="font-semibold text-text-primary">{place.name.en}</span>
      </div>

      <PlaceKeyNotesCard place={place} />

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <IndiaMapLibre
            places={[place]}
            center={place.location.coordinates}
            zoom={12}
            heightClass="h-[320px]"
          />
        </div>
        <Card className="lg:col-span-5">
          <CardContent className="p-5">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <CloudSun className="h-4 w-4 text-brand-saffron" />
              5-Day Weather Forecast ({weather.source})
            </h2>
            {weather.days.length === 0 ? (
              <p className="mt-3 text-xs text-text-secondary">
                Live forecast temporarily unavailable.
              </p>
            ) : (
              <div className="mt-3 space-y-2 text-xs tabular-nums">
                {weather.days.map((d) => (
                  <div
                    key={d.date}
                    className="flex items-center justify-between rounded-xl bg-surface-muted px-3 py-2"
                  >
                    <span className="font-medium">{d.date}</span>
                    <span>
                      {d.tempMinC}°C – {d.tempMaxC}°C · Rain {d.precipitationMm}mm
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <PlaceCommunityPanel placeId={place._id} placeName={place.name.en} />
    </main>
  );
}
