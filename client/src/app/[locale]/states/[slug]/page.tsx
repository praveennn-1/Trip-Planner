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
    stateData = await apiFetch(`/geo/states/${slug}`, { revalidate: 3600 });
    const placesRes = await apiFetch<{ items: PlaceItem[] }>(
      `/places?stateCode=${stateData.state.code}&limit=48`,
      { revalidate: 3600 },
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

      <div className="navy-hero-gradient rounded-3xl border border-[#ADC7E9]/20 p-6 text-[#D8E6F7] md:p-8">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#F4C542]">
          <span>{state.kind === "state" ? "State" : "Union Territory"}</span>
          <span>·</span>
          <span>Wave {state.curationWave}</span>
          <span>·</span>
          <span>{districts.length} Districts</span>
        </div>
        <h1 className="mt-2 text-3xl font-bold md:text-4xl">{state.name.en}</h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-200">{state.overview}</p>
        <p className="mt-2 text-xs text-slate-300">
          Languages: {state.languages.join(", ")} · Best months: {state.bestMonths.join(", ")}
        </p>
      </div>

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <h2 className="text-xl font-bold">Top Places in {state.name.en} ({places.length})</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {places.slice(0, 16).map((p) => (
              <Link key={p._id} href={`/places/${p.slug}`}>
                <Card className="h-full transition hover:border-brand-saffron">
                  <CardContent className="p-4">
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
                    <h3 className="mt-2 font-bold">{p.name.en}</h3>
                    <p className="text-xs text-text-secondary">
                      {p.districtSlug} · {p.type.replace(/_/g, " ")}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </div>

        <div className="lg:col-span-6">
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
              className="rounded-xl border border-border-subtle bg-surface p-3 text-sm transition hover:border-brand-teal"
            >
              <p className="font-semibold">{d.name.en}</p>
              <p className="text-[11px] uppercase text-text-secondary">{d.cityTier}</p>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
