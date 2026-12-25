import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { apiFetch, type DistrictItem, type PlaceItem, type StateUtItem } from "@/lib/api";
import { formatPlaceName, formatPlaceType } from "@/lib/format";
import { IndiaMapLibre } from "@/components/map/IndiaMapLibre";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; districtSlug: string }>;
}): Promise<Metadata> {
  const { slug, districtSlug } = await params;
  return {
    title: `${districtSlug} District (${slug}) Travel Guide`,
    alternates: { canonical: `/states/${slug}/${districtSlug}` },
  };
}

export default async function DistrictDetailPage({
  params,
}: {
  params: Promise<{ slug: string; districtSlug: string }>;
}) {
  const { slug, districtSlug } = await params;
  let state: StateUtItem;
  let district: DistrictItem;
  let places: PlaceItem[] = [];

  try {
    const stateRes = await apiFetch<{ state: StateUtItem }>(`/geo/states/${slug}`, {
      cache: "no-store",
    });
    state = stateRes.state;
    const distRes = await apiFetch<{ district: DistrictItem }>(
      `/geo/districts/${state.code}/${districtSlug}`,
      { cache: "no-store" },
    );
    district = distRes.district;
    const placesRes = await apiFetch<{ items: PlaceItem[] }>(
      `/places?stateCode=${state.code}&districtSlug=${district.slug}&limit=60`,
      { cache: "no-store" },
    );
    places = placesRes.items;
  } catch {
    notFound();
  }

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      <div className="border-b-2 border-rule pb-5">
        <nav
          aria-label="Breadcrumb"
          className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground"
        >
          <Link
            href="/states"
            className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            India
          </Link>
          <span aria-hidden="true">/</span>
          <Link
            href={`/states/${state.slug}`}
            className="hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {state.name.en}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="font-bold text-foreground">{district.name.en}</span>
        </nav>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">{district.name.en} District</h1>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge variant="outline">Cost Tier: {district.cityTier.toUpperCase()}</Badge>
          {district.lgdCode && <Badge variant="outline">LGD: {district.lgdCode}</Badge>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-3 lg:col-span-6">
          <h2 className="text-lg font-bold">
            Places in {district.name.en} ({places.length})
          </h2>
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
                return (
                  <Link
                    key={p._id}
                    href={`/places/${p.slug}`}
                    className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Card className="flex h-full flex-col transition-colors duration-150 hover:border-primary">
                      {photo && (
                        <div className="border-b border-rule bg-surface-muted">
                          <div className="aspect-[16/10] w-full overflow-hidden">
                            <img
                              src={photo.url}
                              alt={photo.caption || formatPlaceName(p.name.en)}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          </div>
                          <p className="truncate border-t border-rule px-3 py-1.5 font-sans text-xs text-muted-foreground">
                            Photo: {photo.attribution} ({photo.license})
                          </p>
                        </div>
                      )}
                      <CardContent className="flex flex-1 flex-col justify-between p-4">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <h3 className="text-lg font-bold group-hover:text-link">
                              {formatPlaceName(p.name.en)}
                            </h3>
                            <Badge variant="outline">{formatPlaceType(p.type)}</Badge>
                          </div>
                          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                            {p.keyNotes.description.value ||
                              `${formatPlaceType(p.type)} stop in ${district.name.en}.`}
                          </p>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                );
              })}
            </div>
          )}
        </div>

        <div className="min-w-0 lg:col-span-6">
          <IndiaMapLibre
            places={places}
            center={district.centroid.coordinates}
            zoom={9}
            heightClass="h-[420px]"
          />
        </div>
      </div>
    </main>
  );
}
