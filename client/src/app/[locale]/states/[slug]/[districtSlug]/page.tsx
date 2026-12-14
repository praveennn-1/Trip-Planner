import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { apiFetch, type DistrictItem, type PlaceItem, type StateUtItem } from "@/lib/api";
import { IndiaMapLibre } from "@/components/map/IndiaMapLibre";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const revalidate = 3600;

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
      revalidate: 3600,
    });
    state = stateRes.state;
    const distRes = await apiFetch<{ district: DistrictItem }>(
      `/geo/districts/${state.code}/${districtSlug}`,
      { revalidate: 3600 },
    );
    district = distRes.district;
    const placesRes = await apiFetch<{ items: PlaceItem[] }>(
      `/places?stateCode=${state.code}&districtSlug=${district.slug}&limit=60`,
      { revalidate: 3600 },
    );
    places = placesRes.items;
  } catch {
    notFound();
  }

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      <div>
        <div className="flex items-center gap-2 text-xs text-text-secondary">
          <Link href="/states" className="hover:underline">India</Link>
          <span>/</span>
          <Link href={`/states/${state.slug}`} className="hover:underline">{state.name.en}</Link>
          <span>/</span>
          <span>{district.name.en}</span>
        </div>
        <h1 className="mt-2 text-3xl font-bold">{district.name.en} District</h1>
        <div className="mt-2 flex flex-wrap gap-2">
          <Badge variant="outline">Cost Tier: {district.cityTier.toUpperCase()}</Badge>
          <Badge variant="outline">Wave {district.curationWave}</Badge>
          {district.lgdCode && <Badge variant="outline">LGD: {district.lgdCode}</Badge>}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          <h2 className="text-lg font-bold">Places in {district.name.en} ({places.length})</h2>
          {places.length === 0 ? (
            <Card>
              <CardContent className="p-5 text-sm text-text-secondary">
                No places imported for this district yet. Editors can trigger an OSM Overpass import
                job from the Admin Console.
              </CardContent>
            </Card>
          ) : (
            <div className="grid gap-3">
              {places.map((p) => (
                <Link key={p._id} href={`/places/${p.slug}`}>
                  <Card className="transition hover:border-brand-saffron">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold">{p.name.en}</h3>
                        <Badge
                          variant={
                            p.verificationTier === "tier1_hero"
                              ? "tier1"
                              : p.verificationTier === "tier2_standard"
                                ? "tier2"
                                : "tier3"
                          }
                        >
                          {p.verificationTier.replace(/_/g, " ")}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-text-secondary">
                        {p.keyNotes.description.value || "Needs verification"}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-6">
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
