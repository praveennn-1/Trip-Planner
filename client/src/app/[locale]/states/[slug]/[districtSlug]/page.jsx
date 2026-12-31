import { notFound } from "next/navigation";
import { findStateOrUt, isValidCoordinates } from "@bharatyatra/shared";
import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";
import { formatPlaceName, formatPlaceType, formatSlugTitle } from "@/lib/format";
import { IndiaMapLibre } from "@/components/map/IndiaMapLibre";
import { PlaceCardImage } from "@/components/places/PlaceCardImage";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }) {
  const { slug, districtSlug } = await params;
  return {
    title: `${formatSlugTitle(districtSlug)} District (${formatSlugTitle(slug)}) Travel Guide`,
    alternates: { canonical: `/states/${slug}/${districtSlug}` },
  };
}

export default async function DistrictDetailPage({ params }) {
  const { slug, districtSlug } = await params;
  let state;
  let district;
  let places = [];

  try {
    const stateRes = await apiFetch(`/geo/states/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });
    state = stateRes?.state;
    if (!state?.code) notFound();
    const distRes = await apiFetch(
      `/geo/districts/${encodeURIComponent(state.code)}/${encodeURIComponent(districtSlug)}`,
      { cache: "no-store" },
    );
    district = distRes?.district;
    if (!district?.slug) notFound();
    const placesRes = await apiFetch(
      `/places?stateCode=${encodeURIComponent(state.code)}&districtSlug=${encodeURIComponent(district.slug)}&limit=60`,
      { cache: "no-store" },
    );
    places = Array.isArray(placesRes?.items) ? placesRes.items.filter(Boolean) : [];
  } catch {
    notFound();
  }

  const stateName = state?.name?.en || formatSlugTitle(slug);
  const districtName = district?.name?.en || formatSlugTitle(districtSlug);
  const safeCenter = isValidCoordinates(district?.centroid?.coordinates)
    ? district.centroid.coordinates
    : isValidCoordinates(state?.centroid?.coordinates)
      ? state.centroid.coordinates
      : findStateOrUt(state?.code)?.centroid || [78.9629, 21.5937];

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      <div className="border-b border-rule pb-5">
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
          <Link href="/states" className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            India
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={`/states/${state.slug || slug}`} className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            {stateName}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-bold text-foreground">{districtName}</span>
        </nav>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{districtName} District</h1>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge variant="outline">
            Cost Tier: {(district.cityTier || "tier3").toUpperCase()}
          </Badge>
          {district.lgdCode && <Badge variant="outline">LGD: {district.lgdCode}</Badge>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-3 lg:col-span-6">
          <h2 className="text-lg font-bold">
            Places in {districtName} ({places.length})
          </h2>
          <ErrorBoundary componentName="DistrictPlacesGrid" contextSlug={`${slug}/${districtSlug}`}>
            {places.length === 0 ? (
              <Card>
                <CardContent className="p-5 text-sm text-muted-foreground">
                  No places listed for this district yet. Editors can run an OpenStreetMap import from
                  the Admin Console.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {places.map((p) => {
                  const photo = p.photos?.[0];
                  const placeName = formatPlaceName(p.name?.en || p.slug);
                  return (
                    <Link
                      key={p._id || p.slug}
                      href={`/places/${p.slug}`}
                      className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <Card className="flex h-full flex-col transition-colors duration-150 hover:border-primary">
                        <div className="border-b border-rule bg-surface-muted">
                          <div className="aspect-[16/10] w-full overflow-hidden">
                            <PlaceCardImage
                              src={photo?.url}
                              placeName={placeName}
                              fallbackLabel={districtName}
                              alt={`${placeName}, ${districtName}, ${stateName}`}
                              className="h-full w-full object-cover"
                            />
                          </div>
                          {photo?.attribution && (
                            <p className="truncate border-t border-rule px-3 py-1.5 font-sans text-xs text-muted-foreground">
                              Photo: {photo.attribution} ({photo.license || "Open License"})
                            </p>
                          )}
                        </div>
                        <CardContent className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <h3 className="text-lg font-bold group-hover:text-link">
                                {placeName}
                              </h3>
                              <Badge variant="outline">{formatPlaceType(p.type)}</Badge>
                            </div>
                            <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                              {p.keyNotes?.description?.value ||
                                `${formatPlaceType(p.type)} stop in ${districtName}.`}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            )}
          </ErrorBoundary>
        </div>

        <div className="min-w-0 lg:col-span-6">
          <ErrorBoundary componentName="DistrictMap" contextSlug={`${slug}/${districtSlug}`}>
            <IndiaMapLibre places={places} center={safeCenter} zoom={9} heightClass="h-[420px]" />
          </ErrorBoundary>
        </div>
      </div>
    </main>
  );
}
