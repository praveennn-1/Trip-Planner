"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslations } from "next-intl";
import { Compass, Filter, MapPin, Plane, Search, Sparkles } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { apiFetch, type PlaceItem, type StateUtItem } from "@/lib/api";
import { IndiaMapLibre } from "@/components/map/IndiaMapLibre";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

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
  const [q, setQ] = useState("");
  const [stateCode, setStateCode] = useState("");
  const [type, setType] = useState("");
  const [tier, setTier] = useState("");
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
    queryKey: ["places-search", q, stateCode, type, tier, wave, wheelchairOnly],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (q.trim()) params.set("q", q.trim());
      if (stateCode) params.set("stateCode", stateCode);
      if (type) params.set("type", type);
      if (tier) params.set("tier", tier);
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
      !tier &&
      !wave &&
      !wheelchairOnly &&
      initialPlaces.length > 0
        ? { engine: "ssr", total: initialPlaces.length, items: initialPlaces }
        : undefined,
  });

  const places = searchData?.items ?? initialPlaces;

  return (
    <div className="min-h-screen bg-canvas pb-24 md:pb-12">
      {/* Deep Midnight Navy Dotted-Map Hero Banner matching reference UI video */}
      <section className="navy-hero-gradient relative overflow-hidden border-b border-[#ADC7E9]/15 px-4 pb-24 pt-8 text-[#D8E6F7] sm:px-6 md:pt-12">
        <div className="dotted-map-overlay pointer-events-none absolute inset-0" />
        <div className="relative mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#ADC7E9]/30 bg-[#ADC7E9]/10 px-3 py-1 text-xs font-semibold text-[#ADC7E9] backdrop-blur-sm">
              <span className="h-2 w-2 rounded-full bg-[#F4C542]" aria-hidden="true" />
              <Compass className="h-3.5 w-3.5 text-[#F4C542]" />
              <span>{t("brand.name")}</span>
              <span>·</span>
              <span>{activeStates.length} States & UTs</span>
              <span>·</span>
              <span>{activeDistrictCount} Districts</span>
            </div>
            <h1 className="mt-3 max-w-4xl text-3xl font-extrabold tracking-tight text-[#D8E6F7] sm:text-4xl">
              {t("home.heroTitle")}
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-[#ADC7E9]/90 sm:text-base">
              {t("home.heroSubtitle")}
            </p>
          </div>

          <div className="hidden items-center gap-3 rounded-3xl border border-[#ADC7E9]/25 bg-[#101933]/80 px-4 py-3 backdrop-blur-md lg:flex">
            <Plane className="h-5 w-5 text-[#F4C542]" />
            <div className="text-xs">
              <div className="font-bold text-[#ADC7E9]">India-Wide Grounded Atlas</div>
              <div className="text-[#ADC7E9]/80">Street & Satellite · Midnight Navy & Powder Blue</div>
            </div>
          </div>
        </div>
      </section>

      {/* Overlapping Elevated Search & Quick-Filter Card */}
      <div className="relative mx-auto -mt-14 max-w-7xl space-y-10 px-4 sm:px-6">
        <Card className="p-5 sm:p-6">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-full bg-surface-muted p-1 text-xs font-semibold">
              <span className="rounded-full bg-surface px-4 py-1.5 text-text-primary shadow-sm">
                Explore Places
              </span>
              <Link
                href="/planner"
                className="rounded-full px-4 py-1.5 text-text-secondary hover:text-text-primary"
              >
                AI Trip Planner
              </Link>
              <Link
                href="/from-my-city"
                className="rounded-full px-4 py-1.5 text-text-secondary hover:text-text-primary"
              >
                From My City
              </Link>
            </div>
            <Badge variant="outline">All 28 States & 8 UTs · Verified Tiers</Badge>
          </div>

          <div className="grid gap-3 md:grid-cols-12">
            <div className="relative min-w-0 md:col-span-5">
              <Search className="absolute left-3.5 top-3.5 h-4 w-4 text-text-secondary" />
              <Input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("home.searchPlaceholder")}
                aria-label="Search Indian places"
                className="h-11 w-full min-w-0 rounded-2xl bg-surface-muted pl-10"
              />
            </div>
            <select
              aria-label="Filter by state or UT"
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
              className="h-11 w-full min-w-0 rounded-2xl border border-border-subtle bg-surface-muted px-3 text-sm font-medium md:col-span-3"
            >
              <option value="">All 28 States & 8 UTs</option>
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
              className="h-11 w-full min-w-0 rounded-2xl border border-border-subtle bg-surface-muted px-3 text-sm font-medium md:col-span-2"
            >
              <option value="">All Types</option>
              <option value="heritage">Heritage</option>
              <option value="temple_pilgrimage">Pilgrimage</option>
              <option value="wildlife">Wildlife</option>
              <option value="fort_palace">Forts & Palaces</option>
              <option value="beach">Beaches</option>
              <option value="waterfall">Waterfalls</option>
              <option value="museum">Museums</option>
              <option value="nature">Nature & Lakes</option>
            </select>
            <Button asChild variant="saffron" className="h-11 md:col-span-2">
              <Link href="/planner">
                <Sparkles className="h-4 w-4" />
                {t("home.planCta")}
              </Link>
            </Button>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
            <span className="flex items-center gap-1 font-semibold text-text-secondary">
              <Filter className="h-3.5 w-3.5" /> Filters:
            </span>
            <select
              aria-label="Filter by verification tier"
              value={tier}
              onChange={(e) => setTier(e.target.value)}
              className="max-w-full rounded-full border border-border-subtle bg-surface-muted px-3 py-1.5 font-medium"
            >
              <option value="">All Tiers</option>
              <option value="tier1_hero">Tier 1 · Verified Hero</option>
              <option value="tier2_standard">Tier 2 · Auto-Checked</option>
              <option value="tier3_long_tail">Tier 3 · Needs Verification</option>
            </select>
            <select
              aria-label="Filter by curation wave"
              value={wave}
              onChange={(e) => setWave(e.target.value)}
              className="max-w-full rounded-full border border-border-subtle bg-surface-muted px-3 py-1.5 font-medium"
            >
              <option value="">All Waves (1–5)</option>
              <option value="1">Wave 1 · South</option>
              <option value="2">Wave 2 · West</option>
              <option value="3">Wave 3 · North + Central</option>
              <option value="4">Wave 4 · East + Northeast</option>
              <option value="5">Wave 5 · Himalayan UTs + Islands</option>
            </select>
            <label className="flex cursor-pointer items-center gap-1.5 rounded-full border border-border-subtle bg-surface-muted px-3 py-1.5 font-medium">
              <input
                type="checkbox"
                checked={wheelchairOnly}
                onChange={(e) => setWheelchairOnly(e.target.checked)}
              />
              Wheelchair Accessible
            </label>
          </div>
        </Card>

        {/* Present India Interactive Map (Street & Satellite) + Verified Places Grid */}
        <section className="grid gap-6 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-6 lg:order-2">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-extrabold">Map of India (Street & Satellite)</h2>
              <span className="text-xs font-medium text-text-secondary">
                Zoom & pan to load live pins
              </span>
            </div>
            <IndiaMapLibre places={places} enableViewportFetch heightClass="h-[540px]" />
          </div>

          <div className="min-w-0 space-y-4 lg:col-span-6 lg:order-1">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-extrabold">
                Verified Places Across India ({searchData?.total ?? places.length})
              </h2>
              {searchError && (
                <span className="rounded-full border border-rose-500/40 bg-rose-950/60 px-3 py-1 text-xs font-semibold text-rose-200">
                  API unavailable: ensure backend server is running on port 4000
                </span>
              )}
              {isFetching && <span className="text-xs text-text-secondary">Searching...</span>}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {places.slice(0, 12).map((p) => (
                <Link key={p._id} href={`/places/${p.slug}`} className="group">
                  <Card className="h-full transition hover:border-sky-400 hover:shadow-md">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between gap-2">
                        <Badge
                          variant={
                            p.verificationTier === "tier1_hero"
                              ? "tier1"
                              : p.verificationTier === "tier2_standard"
                                ? "tier2"
                                : "tier3"
                          }
                        >
                          {p.verificationTier === "tier1_hero"
                            ? "Tier 1 Hero"
                            : p.verificationTier === "tier2_standard"
                              ? "Tier 2"
                              : "Needs Verification"}
                        </Badge>
                        <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[11px] font-bold text-text-secondary">
                          {p.stateCode}
                        </span>
                      </div>
                      <h3 className="mt-2 font-bold group-hover:text-brand-saffron">
                        {p.name.en}
                      </h3>
                      <p className="mt-1 flex items-center gap-1 text-xs text-text-secondary">
                        <MapPin className="h-3 w-3" />
                        {p.districtSlug} · {p.type.replace(/_/g, " ")}
                      </p>
                      <p className="mt-2 line-clamp-2 text-xs text-text-secondary">
                        {p.keyNotes.description.value || "Open map data entry — verify details locally."}
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Boarding-pass inspired State & UT Cards */}
        <section>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-extrabold">{t("home.exploreStates")}</h2>
            <Link href="/states" className="text-sm font-bold text-brand-teal hover:underline">
              View all {activeStates.length} →
            </Link>
          </div>
          <div className="mt-4 grid gap-3.5 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6">
            {activeStates.slice(0, 12).map((s) => (
              <Link key={s.code} href={`/states/${s.slug}`}>
                <Card className="ticket-notches h-full overflow-hidden transition hover:border-sky-400">
                  <div className="navy-hero-gradient px-3.5 py-2.5 text-[#D8E6F7]">
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-[#F4C542]">
                      <span>Wave {s.curationWave}</span>
                      <span>{s.code}</span>
                    </div>
                    <p className="mt-0.5 truncate text-sm font-extrabold">{s.name.en}</p>
                  </div>
                  <div className="border-t border-dashed border-border-subtle px-3.5 py-2.5 text-xs text-text-secondary">
                    <div className="truncate font-medium">{s.capital}</div>
                    <div className="tabular-nums text-[11px]">{s.districtCount ?? 0} districts</div>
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
