"use client";

import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Filter,
  MapPin,
  Route,
  Search,
  ShieldCheck,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { apiFetch, type PlaceItem, type StateUtItem } from "@/lib/api";
import { formatPlaceName, formatPlaceType, formatSlugTitle } from "@/lib/format";
import { CinemaHero, INDIA_PANORAMA_SCENES } from "@/components/home/CinemaHero";
import { IndiaMapLibre } from "@/components/map/IndiaMapLibre";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useWayfindHomeMotion } from "@/components/motion/WayfindMotion";

export function HomeExplorer({
  initialStates,
  initialPlaces,
  totalDistricts,
}: {
  initialStates: StateUtItem[];
  initialPlaces: PlaceItem[];
  totalDistricts: number;
}) {
  const t = useTranslations();
  const rootRef = useRef<HTMLDivElement | null>(null);
  useWayfindHomeMotion(rootRef);

  const [q, setQ] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [type, setType] = useState("");
  const [wave, setWave] = useState("");
  const [wheelchairOnly, setWheelchairOnly] = useState(false);

  const { data: fallbackStatesData } = useQuery({
    queryKey: ["geo-states-client"],
    enabled: initialStates.length === 0,
    queryFn: () =>
      apiFetch<{ totalStatesAndUts: number; totalActiveDistricts: number; items: StateUtItem[] }>(
        "/geo/states",
      ),
  });

  const activeStates =
    initialStates.length > 0 ? initialStates : (fallbackStatesData?.items ?? []);
  const activeDistrictCount =
    totalDistricts > 0 ? totalDistricts : (fallbackStatesData?.totalActiveDistricts ?? 0);

  const {
    data: searchData,
    isFetching,
    error: searchError,
  } = useQuery({
    queryKey: ["places-search", q, stateCode, type, wave, wheelchairOnly],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (stateCode) params.set("stateCode", stateCode);
      if (type) params.set("type", type);
      if (wave) params.set("wave", wave);
      if (wheelchairOnly) params.set("wheelchairAccessible", "true");
      params.set("limit", "24");
      return apiFetch<{ engine: string; total: number; items: PlaceItem[] }>(
        `/places?${params.toString()}`,
      );
    },
    initialData:
      !q &&
      !stateCode &&
      !type &&
      !wave &&
      !wheelchairOnly &&
      initialPlaces.length > 0
        ? { engine: "ssr", total: initialPlaces.length, items: initialPlaces }
        : undefined,
  });

  const places = searchData?.items ?? initialPlaces;

  const localizedScenes = useMemo(() => {
    const keyMap: Record<string, { titleKey: string; noteKey: string }> = {
      north: { titleKey: "home.chapters.himalayaTitle", noteKey: "home.chapters.himalayaNote" },
      west: { titleKey: "home.chapters.heritageTitle", noteKey: "home.chapters.heritageNote" },
      south: { titleKey: "home.chapters.southTitle", noteKey: "home.chapters.southNote" },
      coast: { titleKey: "home.chapters.coastTitle", noteKey: "home.chapters.coastNote" },
    };
    return INDIA_PANORAMA_SCENES.map((scene) => {
      const keys = keyMap[scene.id];
      return keys
        ? {
            ...scene,
            title: t(keys.titleKey),
            note: t(keys.noteKey),
          }
        : scene;
    });
  }, [t]);

  const selectRegion = (regionWave: string) => {
    setWave(regionWave);
    const explorerEl = document.getElementById("explore-india");
    explorerEl?.scrollIntoView({ behavior: "smooth" });
  };

  const selectClass =
    "h-11 w-full min-w-0 cursor-pointer border-2 border-border bg-surface px-3 font-sans text-sm font-medium text-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const pillSelectClass =
    "max-w-full cursor-pointer rounded-none border border-border bg-surface px-3 py-1.5 font-sans text-xs font-medium text-foreground transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

  return (
    <div ref={rootRef} className="min-h-screen bg-background pb-24 lg:pb-14">
      {/* 1. Editorial Cover Panorama Hero with Credited Real Photography */}
      <CinemaHero
        heroEyebrow={t("home.heroEyebrow")}
        heroTitle={t("home.heroTitle")}
        heroSubtitle={t("home.heroSubtitle")}
        planCta={t("home.planCta")}
        exploreCta={t("home.exploreCta")}
        statesCount={activeStates.length}
        districtsCount={activeDistrictCount}
        scenes={localizedScenes}
      />

      {/* 2. Regional Showcase Strip (NORTH / WEST / SOUTH / COAST) */}
      <section aria-label="Explore India regions" className="mx-auto max-w-7xl px-4 pt-12 sm:px-6">
        <div className="dispatch-section-head mb-6 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-display text-3xl sm:text-4xl">Explore India by Region</h2>
          <Link
            href="/states"
            className={`font-sans text-xs font-bold text-link underline underline-offset-4 ${focusRing}`}
          >
            Browse all regions
          </Link>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {localizedScenes.map((scene) => {
            const isSelected = wave === scene.wave;
            return (
              <button
                key={scene.id}
                type="button"
                onClick={() => selectRegion(scene.wave)}
                aria-pressed={isSelected}
                className={`wf-scroll-card group flex h-full cursor-pointer flex-col border border-rule border-t-4 bg-surface text-left transition-colors duration-150 ${
                  isSelected
                    ? "border-t-primary border-primary"
                    : "border-t-foreground hover:border-primary hover:border-t-primary"
                } ${focusRing}`}
              >
                <div className="relative w-full overflow-hidden border-b border-rule bg-surface-muted">
                  <img
                    src={scene.imageUrl}
                    alt={`${scene.placeName}, ${scene.stateLabel}`}
                    loading="lazy"
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <span className="absolute left-2.5 top-2.5 border border-hero-border bg-hero px-2.5 py-0.5 font-mono text-[11px] font-bold text-hero-accent">
                    {scene.regionCode}
                  </span>
                </div>
                <div className="border-b border-rule bg-surface-muted px-3 py-2 font-sans text-xs text-muted-foreground">
                  <span className="block truncate">
                    {scene.placeName}, {scene.stateLabel} ({scene.license})
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <h3 className="font-display text-2xl font-extrabold leading-tight text-foreground group-hover:text-link">
                      {scene.title}
                    </h3>
                    <p className="mt-1.5 font-serif text-base leading-relaxed text-muted-foreground">
                      {scene.note}
                    </p>
                  </div>
                  <p className="mt-3 font-sans text-sm font-bold text-link underline underline-offset-4">
                    Filter {scene.regionCode} places
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 3. Magazine Spread: Traveler Problem & Verification Guide */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="grid gap-8 border-t-4 border-foreground pt-8 lg:grid-cols-12 lg:items-start">
          <div className="wf-scroll-card space-y-5 lg:col-span-7">
            <h2 className="font-display text-3xl leading-[1.02] tracking-tight text-foreground sm:text-5xl">
              {t("home.problemTitle")}
            </h2>
            <p className="max-w-2xl font-serif text-base leading-relaxed text-muted-foreground sm:text-lg">
              {t("home.problemBody")}
            </p>
            <p className="border-l-4 border-primary pl-4 font-serif text-base font-normal leading-relaxed text-foreground sm:text-lg">
              {t("home.stakesLine")}
            </p>
            <div className="pt-1">
              <Button asChild variant="primary" size="lg">
                <Link href="/planner">
                  <Route className="h-4 w-4" aria-hidden="true" />
                  <span>{t("home.planCta")}</span>
                </Link>
              </Button>
            </div>
          </div>

          <Card className="wf-scroll-card p-6 lg:col-span-5">
            <div className="flex items-center gap-2 font-sans text-base font-bold text-link">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>{t("home.guideTitle")}</span>
            </div>
            <p className="mt-3 font-serif text-base leading-relaxed text-muted-foreground sm:text-lg">
              {t("home.guideBody")}
            </p>
          </Card>
        </div>
      </section>

      {/* 4. Three-Step Dispatch Plan */}
      <section className="border-y border-rule bg-surface">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:py-12">
          <div className="dispatch-section-head flex flex-wrap items-baseline justify-between gap-4">
            <h2 className="font-display text-2xl leading-tight sm:text-4xl">
              {t("home.stepsTitle")}
            </h2>
            <Link
              href="/planner"
              className={`inline-flex items-center gap-1.5 font-sans text-sm font-bold text-link underline underline-offset-4 ${focusRing}`}
            >
              <span>{t("home.planCta")}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-6 pt-6 md:grid-cols-3">
            <div className="wf-scroll-card space-y-2 md:border-r md:border-rule md:pr-6">
              <div className="flex items-center gap-2 font-sans text-sm font-bold text-link">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Step 1</span>
              </div>
              <h3 className="text-lg font-extrabold">{t("home.step1Title")}</h3>
              <p className="font-serif text-base leading-relaxed text-muted-foreground">
                {t("home.step1Body")}
              </p>
            </div>
            <div className="wf-scroll-card space-y-2 md:border-r md:border-rule md:pr-6">
              <div className="flex items-center gap-2 font-sans text-sm font-bold text-link">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Step 2</span>
              </div>
              <h3 className="text-lg font-extrabold">{t("home.step2Title")}</h3>
              <p className="font-serif text-base leading-relaxed text-muted-foreground">
                {t("home.step2Body")}
              </p>
            </div>
            <div className="wf-scroll-card space-y-2">
              <div className="flex items-center gap-2 font-sans text-sm font-bold text-link">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Step 3</span>
              </div>
              <h3 className="text-lg font-extrabold">{t("home.step3Title")}</h3>
              <p className="font-serif text-base leading-relaxed text-muted-foreground">
                {t("home.step3Body")}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Interactive Search, Framed India Map & Equal-Height Destination Guides */}
      <div id="explore-india" className="mx-auto mt-10 max-w-7xl space-y-12 px-4 sm:px-6">
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="grid w-full grid-cols-3 border border-border bg-surface text-center font-sans text-[11px] font-medium sm:inline-grid sm:w-auto sm:grid-flow-col sm:auto-cols-max sm:text-xs">
              <span className="border-r border-border bg-accent px-2 py-1.5 text-accent-foreground sm:px-4">
                Places
              </span>
              <Link
                href="/planner"
                className={`border-r border-border px-2 py-1.5 text-foreground hover:bg-surface-muted sm:px-4 ${focusRing}`}
              >
                Trip planner
              </Link>
              <Link
                href="/from-my-city"
                className={`px-2 py-1.5 text-foreground hover:bg-surface-muted sm:px-4 ${focusRing}`}
              >
                From my city
              </Link>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-6 lg:grid-cols-12">
            <div className="relative min-w-0 sm:col-span-6 lg:col-span-5">
              <Search
                className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("home.searchPlaceholder")}
                aria-label="Search Indian places"
                className="pl-10 font-sans"
              />
            </div>
            <select
              aria-label="Filter by state or UT"
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
              className={`${selectClass} sm:col-span-2 lg:col-span-3`}
            >
              <option value="">All states and UTs</option>
              {activeStates.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.name.en} ({s.code})
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by place type"
              value={type}
              onChange={(e) => setType(e.target.value)}
              className={`${selectClass} sm:col-span-2 lg:col-span-2`}
            >
              <option value="">All types</option>
              <option value="heritage">Heritage</option>
              <option value="temple_pilgrimage">Temple &amp; Pilgrimage</option>
              <option value="wildlife">Wildlife</option>
              <option value="fort_palace">Forts &amp; Palaces</option>
              <option value="beach">Beaches</option>
              <option value="waterfall">Waterfalls</option>
              <option value="museum">Museums</option>
              <option value="nature">Nature &amp; Lakes</option>
            </select>
            <Button asChild variant="primary" className="sm:col-span-2 lg:col-span-2">
              <Link href="/planner">
                <Route className="h-4 w-4" aria-hidden="true" />
                <span>{t("home.planCta")}</span>
              </Link>
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-rule pt-3 font-sans text-sm">
            <span className="flex items-center gap-1.5 font-bold text-foreground">
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Filters</span>
            </span>
            <select
              aria-label="Filter by region group"
              value={wave}
              onChange={(e) => setWave(e.target.value)}
              className={pillSelectClass}
            >
              <option value="">All regions</option>
              <option value="1">South India</option>
              <option value="2">West India</option>
              <option value="3">North and Central India</option>
              <option value="4">East and Northeast India</option>
              <option value="5">Himalayan UTs and Islands</option>
            </select>
            <label className="flex cursor-pointer items-center gap-1.5 border border-border bg-surface px-3 py-1.5 font-medium text-foreground">
              <input
                type="checkbox"
                checked={wheelchairOnly}
                onChange={(e) => setWheelchairOnly(e.target.checked)}
                className="h-3.5 w-3.5 cursor-pointer accent-primary"
              />
              <span>Wheelchair accessible</span>
            </label>
          </div>
        </Card>

        {/* Framed Map of India + Equal-Height Destination Guides */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 lg:order-2 lg:col-span-6">
            <div className="dispatch-section-head mb-3 flex items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl sm:text-3xl">Map of India</h2>
              <span className="font-sans text-xs text-muted-foreground">
                Pan or zoom to refresh nearby pins
              </span>
            </div>
            <div className="wf-curtain">
              <IndiaMapLibre places={places} enableViewportFetch heightClass="h-[540px]" />
            </div>
          </div>

          <div className="min-w-0 space-y-4 lg:order-1 lg:col-span-6">
            <div className="dispatch-section-head flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-2xl sm:text-3xl">
                Places across India ({searchData?.total ?? places.length})
              </h2>
              {searchError && (
                <span
                  role="alert"
                  className="border border-destructive-border bg-destructive-surface px-3 py-1 font-sans text-xs font-medium text-destructive-text"
                >
                  Place service is offline. Start the API server on port 4000 and reload.
                </span>
              )}
              {isFetching && (
                <span role="status" className="font-sans text-xs text-muted-foreground">
                  Updating list...
                </span>
              )}
            </div>

            {places.length === 0 && !isFetching && !searchError ? (
              <Card>
                <CardContent className="p-6 font-serif text-base text-muted-foreground">
                  No places matched those filters. Clear a filter or search another district.
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {places.slice(0, 12).map((p) => {
                  const photo = p.photos?.[0];
                  const districtTitle = formatSlugTitle(p.districtSlug);
                  const categoryLabel = formatPlaceType(p.type);
                  return (
                    <Link
                      key={p._id}
                      href={`/places/${p.slug}`}
                      className={`wf-scroll-card group block h-full ${focusRing}`}
                    >
                      <Card className="flex h-full flex-col transition-colors duration-150 hover:border-primary">
                        {/* Uniform Equal-Height Media Slot across every card */}
                        <div className="border-b border-rule bg-surface-muted">
                          {photo ? (
                            <div className="aspect-[16/10] w-full overflow-hidden">
                              <img
                                src={photo.url}
                                alt={photo.caption || formatPlaceName(p.name.en)}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            </div>
                          ) : (
                            <div className="flex aspect-[16/10] w-full flex-col justify-between bg-hero p-4 text-hero-foreground">
                              <div className="flex items-center justify-between font-sans text-xs">
                                <span className="inline-flex items-center gap-1.5 text-hero-muted">
                                  <Compass
                                    className="h-3.5 w-3.5 text-hero-accent"
                                    aria-hidden="true"
                                  />
                                  <span>{categoryLabel}</span>
                                </span>
                                <span className="wayfind-figure-amber font-mono">
                                  {p.stateCode}
                                </span>
                              </div>
                              <div>
                                <p className="font-display text-2xl font-extrabold leading-tight text-hero-foreground">
                                  {districtTitle || p.stateCode}
                                </p>
                                <p className="mt-1 font-sans text-[11px] text-hero-muted">
                                  {categoryLabel} · {p.stateCode}
                                </p>
                              </div>
                            </div>
                          )}
                          <p className="truncate border-t border-rule px-3 py-1.5 font-sans text-xs text-muted-foreground">
                            {photo
                              ? `Photo: ${photo.attribution} (${photo.license})`
                              : `${categoryLabel} (${p.stateCode})`}
                          </p>
                        </div>

                        <CardContent className="flex flex-1 flex-col justify-between p-4">
                          <div>
                            <div className="flex items-center justify-between gap-2">
                              <span className="border border-rule bg-surface-muted px-2.5 py-0.5 font-sans text-xs font-bold text-foreground">
                                {categoryLabel}
                              </span>
                              <span className="border border-rule bg-surface-muted px-2 py-0.5 font-mono text-xs font-bold text-foreground">
                                {p.stateCode}
                              </span>
                            </div>
                            <h3 className="mt-2.5 font-sans text-lg font-extrabold leading-snug group-hover:text-link">
                              {formatPlaceName(p.name.en)}
                            </h3>
                            <p className="mt-1 flex items-center gap-1 font-sans text-sm text-muted-foreground">
                              <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <span className="truncate">{districtTitle}</span>
                            </p>
                          </div>
                          <p className="mt-2.5 line-clamp-2 font-serif text-base leading-relaxed text-muted-foreground">
                            {p.keyNotes.description.value ||
                              `${categoryLabel} destination in ${districtTitle}, ${p.stateCode}.`}
                          </p>
                        </CardContent>
                      </Card>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* State & UT Directory Grid */}
        <section>
          <div className="dispatch-section-head flex items-baseline justify-between gap-2">
            <h2 className="font-display text-2xl sm:text-3xl">{t("home.exploreStates")}</h2>
            <Link
              href="/states"
              className={`font-sans text-xs font-bold text-link underline underline-offset-4 ${focusRing}`}
            >
              View all {activeStates.length}
            </Link>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6">
            {activeStates.slice(0, 12).map((s) => (
              <Link
                key={s.code}
                href={`/states/${s.slug}`}
                className={`wf-scroll-card block h-full ${focusRing}`}
              >
                <Card className="h-full transition-colors duration-150 hover:border-primary">
                  <div className="flex items-center justify-between border-b border-rule bg-surface-muted px-3 py-1.5 font-sans text-[11px] font-bold text-foreground">
                    <span>{s.kind === "state" ? "State" : "UT"}</span>
                    <span className="font-mono text-link">{s.code}</span>
                  </div>
                  <div className="p-3">
                    <p className="truncate font-sans text-sm font-extrabold text-foreground">
                      {s.name.en}
                    </p>
                    <p className="mt-1 truncate font-serif text-xs text-muted-foreground">
                      {s.capital}
                    </p>
                    <p className="mt-0.5 font-sans tabular-nums text-[11px] text-muted-foreground">
                      {s.districtCount ?? 0} districts
                    </p>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
