import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { apiFetch, type DistrictItem, type PlaceItem, type StateUtItem } from "@/lib/api";
import { formatPlaceName, formatPlaceType, formatSlugTitle } from "@/lib/format";
import { IndiaMapLibre } from "@/components/map/IndiaMapLibre";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const data = await apiFetch<{ state: StateUtItem; districtCount: number }>(
      `/geo/states/${slug}`,
      { revalidate: 3600 },
    );
    return {
      title: `${data.state.name.en} Tourism Guide (${data.districtCount} Districts)`,
      description: data.state.overview,
      alternates: { canonical: `/states/${data.state.slug}` },
    };
  } catch {
    return { title: "State Guide" };
  }
}

export default async function StateDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let stateData: { state: StateUtItem; districtCount: number; districts: DistrictItem[] };
  let places: PlaceItem[] = [];

  try {
    stateData = await apiFetch(`/geo/states/${slug}`, { cache: "no-store" });
    const placesRes = await apiFetch<{ items: PlaceItem[] }>(
      `/places?stateCode=${stateData.state.code}&limit=48`,
      { cache: "no-store" },
    );
    places = placesRes.items;
  } catch {
    notFound();
  }

  const { state, districts } = stateData;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    name: state.name.en,
    description: state.overview,
    geo: {
      "@type": "GeoCoordinates",
      latitude: state.centroid.coordinates[1],
      longitude: state.centroid.coordinates[0],
    },
  };

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <div className="wayfind-ink-band border-2 border-border p-6 md:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-hero-accent">
          <span>{state.kind === "state" ? "State" : "Union Territory"}</span>
          <span aria-hidden="true">|</span>
          <span>{districts.length} Districts</span>
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight text-hero-muted md:text-4xl">
          {state.name.en}
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-hero-foreground/90">{state.overview}</p>
        <p className="mt-3 text-xs text-hero-muted/85">
          Languages: {state.languages.join(", ")} | Best months: {state.bestMonths.join(", ")}
        </p>
      </div>

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-6">
          <h2 className="text-xl font-bold">
            Top Places in {state.name.en} ({places.length})
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {places.slice(0, 16).map((p) => {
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
                        <Badge variant="outline">{formatPlaceType(p.type)}</Badge>
                        <h3 className="mt-2 text-lg font-bold group-hover:text-link">
                          {formatPlaceName(p.name.en)}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                          {formatSlugTitle(p.districtSlug)}
                        </p>
                      </div>
                      <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                        {p.keyNotes.description.value ||
                          `${formatPlaceType(p.type)} stop in ${formatSlugTitle(p.districtSlug)}, ${state.name.en}.`}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
          </div>
        </div>

        <div className="min-w-0 lg:col-span-6">
          <h2 className="mb-3 text-xl font-bold">{state.name.en} Map</h2>
          <IndiaMapLibre
            places={places}
            center={state.centroid.coordinates}
            zoom={6.2}
            heightClass="h-[440px]"
          />
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold">
          All {districts.length} Districts in {state.name.en}
        </h2>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {districts.map((d) => (
            <Link
              key={d._id}
              href={`/states/${state.slug}/${d.slug}`}
              className="border-2 border-border bg-surface p-3 text-sm transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <p className="font-bold">{d.name.en}</p>
              <p className="text-[11px] capitalize text-muted-foreground">{d.cityTier}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
