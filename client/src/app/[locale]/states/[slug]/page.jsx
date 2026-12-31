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

function buildSafeStateFallback(slugOrCode) {
  const canonical = findStateOrUt(slugOrCode);
  if (!canonical) return null;
  return {
    state: {
      code: canonical.code,
      slug: canonical.slug,
      name: { en: canonical.name },
      kind: canonical.kind,
      capital: canonical.capital,
      overview: `${canonical.name} (${canonical.kind === "state" ? "State" : "Union Territory"}) — capital ${canonical.capital}.`,
      languages: ["English", "Hindi"],
      bestMonths: [10, 11, 12, 1, 2, 3],
      centroid: { type: "Point", coordinates: canonical.centroid },
    },
    districts: [],
  };
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  try {
    const data = await apiFetch(`/geo/states/${encodeURIComponent(slug)}`, { revalidate: 3600 });
    const stateName = data?.state?.name?.en || formatSlugTitle(slug);
    return {
      title: `${stateName} Tourism Guide (${data?.districtCount ?? 0} Districts)`,
      description: data?.state?.overview || `Travel guide for ${stateName}, India.`,
      alternates: { canonical: `/states/${data?.state?.slug || slug}` },
    };
  } catch {
    const canonical = findStateOrUt(slug);
    return { title: canonical ? `${canonical.name} Tourism Guide` : "State Guide" };
  }
}

export default async function StateDetailPage({ params }) {
  const { slug } = await params;
  let stateData = null;
  let places = [];
  let placesError = false;

  try {
    const res = await apiFetch(`/geo/states/${encodeURIComponent(slug)}`, { cache: "no-store" });
    if (res?.state) {
      stateData = res;
    }
  } catch (err) {
    if (process.env.NODE_ENV !== "production") {
      console.error("[StateDetailPage] Failed fetching state:", slug, err?.message || err);
    }
  }

  if (!stateData) {
    stateData = buildSafeStateFallback(slug);
  }
  if (!stateData?.state) {
    notFound();
  }

  const state = stateData.state;
  const stateCode = String(state.code || "").trim().toUpperCase();
  const stateName = state.name?.en || formatSlugTitle(slug);
  const districts = Array.isArray(stateData.districts) ? stateData.districts.filter(Boolean) : [];
  const languages = Array.isArray(state.languages) ? state.languages.filter(Boolean) : [];
  const bestMonths = Array.isArray(state.bestMonths) ? state.bestMonths.filter(Boolean) : [];
  const safeCenter = isValidCoordinates(state.centroid?.coordinates)
    ? state.centroid.coordinates
    : findStateOrUt(stateCode)?.centroid || [78.9629, 21.5937];

  if (stateCode) {
    try {
      const placesRes = await apiFetch(
        `/places?stateCode=${encodeURIComponent(stateCode)}&limit=300`,
        { cache: "no-store" },
      );
      places = Array.isArray(placesRes?.items) ? placesRes.items.filter(Boolean) : [];
    } catch (err) {
      placesError = true;
      if (process.env.NODE_ENV !== "production") {
        console.error("[StateDetailPage] Failed fetching places for", stateCode, err?.message || err);
      }
    }
  }

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "TouristDestination",
    name: stateName,
    description: state.overview || `${stateName} travel guide`,
    geo: {
      "@type": "GeoCoordinates",
      latitude: safeCenter[1],
      longitude: safeCenter[0],
    },
  };

  return (
    <main className="space-y-10 bg-[var(--cream)] px-[var(--edge)] py-[clamp(40px,6vh,72px)] text-[var(--ink)]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <div className="rounded-[24px] bg-[#0f1b2c] p-7 text-[#f7f0e3] md:p-12">
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium uppercase tracking-[0.28em] text-[#eec39f]">
          <span>{state.kind === "state" ? "State" : "Union Territory"}</span>
          <span aria-hidden="true">|</span>
          <span>{districts.length} Districts</span>
          {stateCode && (
            <>
              <span aria-hidden="true">|</span>
              <span>{stateCode}</span>
            </>
          )}
        </div>
        <h1 className="mt-3 font-serif text-[clamp(36px,5vw,68px)] font-light leading-[1.04]">
          {stateName}
        </h1>
        <p className="mt-4 max-w-3xl text-base font-light leading-relaxed text-[#f7f0e3]/85">
          {state.overview || `Explore destinations across ${stateName}.`}
        </p>
        {(languages.length > 0 || bestMonths.length > 0) && (
          <p className="mt-4 text-xs uppercase tracking-[0.18em] text-[#e8b48c]">
            {languages.length > 0 ? `Languages: ${languages.join(", ")}` : ""}
            {languages.length > 0 && bestMonths.length > 0 ? " · " : ""}
            {bestMonths.length > 0 ? `Best months: ${bestMonths.join(", ")}` : ""}
          </p>
        )}
      </div>

      <section className="grid gap-6 lg:grid-cols-12">
        <div className="min-w-0 space-y-4 lg:col-span-6">
          <h2 className="text-xl font-bold">
            Top Places in {stateName} ({places.length})
          </h2>
          <ErrorBoundary componentName="StatePlacesGrid" contextSlug={slug}>
            {places.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-sm text-muted-foreground">
                  {placesError
                    ? `We couldn't reach the places API for ${stateName} right now. Please try again in a moment.`
                    : `Places for ${stateName} are being curated. Check the district list below or plan a trip from the AI Planner.`}
                </CardContent>
              </Card>
            ) : (
              <div className="grid max-h-[720px] gap-4 overflow-y-auto pr-1 sm:grid-cols-2">
                {places.map((p) => {
                  const photo = p.photos?.[0];
                  const placeName = formatPlaceName(p.name?.en || p.slug || "Destination");
                  const districtLabel = formatSlugTitle(p.districtSlug || "");
                  return (
                    <a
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
                              fallbackLabel={districtLabel || stateName}
                              alt={`${placeName}${districtLabel ? `, ${districtLabel}` : ""}, ${stateName}`}
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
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
                            <Badge variant="outline">{formatPlaceType(p.type)}</Badge>
                            <h3 className="mt-2 text-lg font-bold group-hover:text-link">
                              {placeName}
                            </h3>
                            <p className="text-sm text-muted-foreground">
                              {districtLabel || stateName}
                            </p>
                          </div>
                          <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
                            {p.keyNotes?.description?.value ||
                              `${formatPlaceType(p.type)} stop in ${districtLabel || stateName}.`}
                          </p>
                        </CardContent>
                      </Card>
                    </a>
                  );
                })}
              </div>
            )}
          </ErrorBoundary>
        </div>

        <div className="min-w-0 lg:col-span-6">
          <h2 className="mb-3 text-xl font-bold">{stateName} Map</h2>
          <ErrorBoundary
            componentName="StateDetailMap"
            contextSlug={slug}
            title="Interactive map temporarily unavailable"
          >
            <IndiaMapLibre
              places={places}
              center={safeCenter}
              zoom={state.kind === "union_territory" ? 8.5 : 6.2}
              heightClass="h-[440px]"
            />
          </ErrorBoundary>
        </div>
      </section>

      <section>
        <h2 className="text-xl font-bold">
          All {districts.length} Districts in {stateName}
        </h2>
        <ErrorBoundary componentName="StateDistrictsList" contextSlug={slug}>
          {districts.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">
              District metadata for {stateName} is currently unavailable.
            </p>
          ) : (
            <div className="mt-4 grid gap-2.5 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
              {districts.map((d) => (
                <Link
                  key={d._id || d.slug}
                  href={`/states/${state.slug || slug}/${d.slug}`}
                  className="border border-rule bg-surface p-3 text-sm transition-colors duration-150 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <p className="font-bold">{d.name?.en || formatSlugTitle(d.slug)}</p>
                  <p className="text-[11px] capitalize text-muted-foreground">
                    {d.cityTier || "tier3"}
                  </p>
                </Link>
              ))}
            </div>
          )}
        </ErrorBoundary>
      </section>
    </main>
  );
}
