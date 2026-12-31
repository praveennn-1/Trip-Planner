import { notFound } from "next/navigation";
import { findStateOrUt, isValidCoordinates } from "@bharatyatra/shared";
import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";
import { formatPlaceName, formatSlugTitle } from "@/lib/format";
import { PlaceKeyNotesCard } from "@/components/places/PlaceKeyNotesCard";
import { PlaceCommunityPanel } from "@/components/places/PlaceCommunityPanel";
import { WeatherForecastCard } from "@/components/places/WeatherForecastCard";
import { IndiaMapLibre } from "@/components/map/IndiaMapLibre";
import { ErrorBoundary } from "@/components/ErrorBoundary";

export const revalidate = 3600;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  try {
    const { place } = await apiFetch(`/places/${encodeURIComponent(slug)}`, {
      revalidate: 3600,
    });
    const placeName = place?.name?.en || formatSlugTitle(slug);
    return {
      title: `${placeName} (${place?.stateCode || "IN"}) | Place Guide & INR Notes`,
      description:
        place?.keyNotes?.description?.value ||
        `Verified travel notes, coordinates, and INR budget guide for ${placeName}.`,
      alternates: { canonical: `/places/${place?.slug || slug}` },
    };
  } catch {
    return { title: "Place Guide" };
  }
}

export default async function PlaceDetailPage({ params }) {
  const { slug } = await params;
  let place;
  let relatedVisuals = [];
  let weather = { source: "Open-Meteo", days: [] };

  try {
    const res = await apiFetch(`/places/${encodeURIComponent(slug)}`, {
      revalidate: 3600,
    });
    place = res?.place;
    relatedVisuals = Array.isArray(res?.relatedVisuals) ? res.relatedVisuals : [];
    weather = await apiFetch(`/places/${encodeURIComponent(slug)}/weather`, {
      revalidate: 3600,
    }).catch(() => weather);
  } catch {
    notFound();
  }

  if (!place) notFound();

  const placeName = formatPlaceName(place.name?.en || slug);
  const safeCoords = isValidCoordinates(place.location?.coordinates)
    ? place.location.coordinates
    : findStateOrUt(place.stateCode)?.centroid || [78.9629, 21.5937];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristAttraction",
    name: placeName,
    description: place.keyNotes?.description?.value ?? undefined,
    geo: {
      "@type": "GeoCoordinates",
      latitude: safeCoords[1],
      longitude: safeCoords[0],
    },
  };

  return (
    <main className="space-y-8 bg-[var(--cream)] px-[var(--edge)] py-[clamp(40px,6vh,72px)] text-[var(--ink)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <Link href="/states" className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          India
        </Link>
        <span aria-hidden="true">/</span>
        <span>{place.stateCode}</span>
        <span aria-hidden="true">/</span>
        <span>{formatSlugTitle(place.districtSlug)}</span>
        <span aria-hidden="true">/</span>
        <span className="font-bold text-foreground">{placeName}</span>
      </nav>

      <ErrorBoundary componentName="PlaceKeyNotesCard" contextSlug={slug}>
        <PlaceKeyNotesCard place={place} relatedVisuals={relatedVisuals} />
      </ErrorBoundary>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-7">
          <ErrorBoundary componentName="PlaceMap" contextSlug={slug}>
            <IndiaMapLibre places={[place]} center={safeCoords} zoom={12} heightClass="h-[340px]" />
          </ErrorBoundary>
        </div>
        <div className="lg:col-span-5">
          <ErrorBoundary componentName="WeatherForecastCard" contextSlug={slug}>
            <WeatherForecastCard
              lat={safeCoords[1]}
              lng={safeCoords[0]}
              placeName={placeName}
              initialDays={Array.isArray(weather?.days) ? weather.days : []}
            />
          </ErrorBoundary>
        </div>
      </div>

      <ErrorBoundary componentName="PlaceCommunityPanel" contextSlug={slug}>
        <PlaceCommunityPanel placeId={place._id} placeName={placeName} />
      </ErrorBoundary>
    </main>
  );
}
