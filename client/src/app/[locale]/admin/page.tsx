"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Activity,
  AlertTriangle,
  ArrowLeftRight,
  ArrowRight,
  Check,
  Database,
  DollarSign,
  Flag,
  Layers,
  Plus,
  RefreshCw,
  ShieldCheck,
  Sliders,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";
import { useAppStore } from "@/store/useAppStore";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";

type AdminTab =
  | "overview"
  | "places"
  | "imports"
  | "duplicates"
  | "reports"
  | "waves"
  | "rates"
  | "curated"
  | "moderation"
  | "flags";

export default function AdminDashboardPage() {
  const qc = useQueryClient();
  const { user, accessToken } = useAppStore();
  const [tab, setTab] = useState<AdminTab>("overview");
  const [waveFilter, setWaveFilter] = useState("1");
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Place CRUD state
  const [placeSearch, setPlaceSearch] = useState("");
  const [newPlaceName, setNewPlaceName] = useState("");
  const [newPlaceType, setNewPlaceType] = useState("heritage");
  const [newPlaceLng, setNewPlaceLng] = useState("80.2707");
  const [newPlaceLat, setNewPlaceLat] = useState("13.0827");
  const [newPlaceDesc, setNewPlaceDesc] = useState("");

  // Import state
  const [importIso, setImportIso] = useState("IN-TN");
  const [importCode, setImportCode] = useState("TN");

  // Curated trip builder state
  const [curatedTitle, setCuratedTitle] = useState("");
  const [curatedState, setCuratedState] = useState("TN");
  const [curatedSummary, setCuratedSummary] = useState("");
  const [curatedPlaceIds, setCuratedPlaceIds] = useState("");

  const isAllowed = Boolean(accessToken && (user?.role === "admin" || user?.role === "editor"));

  const { data: analytics } = useQuery({
    queryKey: ["admin-analytics", isAllowed],
    enabled: isAllowed,
    queryFn: () =>
      apiFetch<{
        usersTotal: number;
        tripsTotal: number;
        placesTotal: number;
        openReports: number;
        pendingReviews: number;
        byTier: Array<{ _id: string; count: number }>;
        byWave: Array<{ _id: number; count: number }>;
      }>("/admin/analytics", { token: accessToken }),
  });

  const { data: aiCosts } = useQuery({
    queryKey: ["admin-ai-costs", isAllowed],
    enabled: isAllowed,
    queryFn: () =>
      apiFetch<{
        summary: { generations: number; totalTokens: number; totalCostUsd: number; avgLatencyMs: number };
        recentLogs: Array<{
          _id: string;
          stateCode: string;
          provider: string;
          aiModel: string;
          tokensUsed: number;
          estimatedCostUsd: number;
          latencyMs: number;
        }>;
      }>("/admin/ai-costs", { token: accessToken }),
  });

  const { data: placesList } = useQuery({
    queryKey: ["admin-places", placeSearch, isAllowed],
    enabled: isAllowed && (tab === "places" || tab === "curated"),
    queryFn: () =>
      apiFetch<{
        items: Array<{
          _id: string;
          slug: string;
          name: { en: string };
          type: string;
          stateCode: string;
          districtSlug: string;
          verificationTier: string;
          verificationStatus: string;
          curationWave: number;
        }>;
      }>(`/admin/places?q=${encodeURIComponent(placeSearch)}`, { token: accessToken }),
  });

  const { data: importsList } = useQuery({
    queryKey: ["admin-imports", isAllowed],
    enabled: isAllowed && tab === "imports",
    queryFn: () =>
      apiFetch<{
        items: Array<{
          _id: string;
          pipeline: string;
          stateIsoCode: string;
          status: string;
          stats: { inserted: number; updated: number; rejectedPolygon: number };
          createdAt: string;
        }>;
      }>("/admin/imports", { token: accessToken }),
  });

  const { data: duplicatesList } = useQuery({
    queryKey: ["admin-duplicates", isAllowed],
    enabled: isAllowed && tab === "duplicates",
    queryFn: () =>
      apiFetch<{
        items: Array<{
          _id: string;
          similarityScore: number;
          distanceMeters: number;
          primaryPlaceId?: { name?: { en: string }; stateCode?: string };
          duplicatePlaceId?: { name?: { en: string }; stateCode?: string };
        }>;
      }>("/admin/duplicates", { token: accessToken }),
  });

  const { data: reportsList } = useQuery({
    queryKey: ["admin-reports", isAllowed],
    enabled: isAllowed && tab === "reports",
    queryFn: () =>
      apiFetch<{
        items: Array<{
          _id: string;
          field: string;
          suggestedValue: string;
          note: string;
          status: string;
          placeId?: { name?: { en: string }; slug?: string };
        }>;
      }>("/admin/error-reports?status=open", { token: accessToken }),
  });

  const { data: waveList } = useQuery({
    queryKey: ["admin-waves", waveFilter, isAllowed],
    enabled: isAllowed && tab === "waves",
    queryFn: () =>
      apiFetch<{
        items: Array<{
          _id: string;
          slug: string;
          name: { en: string };
          stateCode: string;
          curationWave: number;
          verificationTier: string;
        }>;
      }>(`/admin/tier-promotions?wave=${waveFilter}`, { token: accessToken }),
  });

  const { data: ratesList } = useQuery({
    queryKey: ["admin-rates", isAllowed],
    enabled: isAllowed && tab === "rates",
    queryFn: () =>
      apiFetch<{
        items: Array<{
          _id: string;
          cityTier: string;
          season: string;
          travelStyle: string;
          stayPerNightInr: { low: number; high: number };
          foodPerDayInr: { low: number; high: number };
        }>;
      }>("/cost/rates"),
  });

  const { data: reviewsList } = useQuery({
    queryKey: ["admin-reviews", isAllowed],
    enabled: isAllowed && tab === "moderation",
    queryFn: () =>
      apiFetch<{
        items: Array<{
          _id: string;
          userName: string;
          rating: number;
          comment: string;
          placeId?: { name?: { en: string } };
        }>;
      }>("/admin/reviews?status=pending", { token: accessToken }),
  });

  const { data: tripsModList } = useQuery({
    queryKey: ["admin-trips-mod", isAllowed],
    enabled: isAllowed && tab === "moderation",
    queryFn: () =>
      apiFetch<{
        items: Array<{ _id: string; title: string; stateCode: string; isFlagged: boolean }>;
      }>("/admin/trips", { token: accessToken }),
  });

  const { data: settingsData } = useQuery({
    queryKey: ["admin-settings", isAllowed],
    enabled: isAllowed && tab === "flags",
    queryFn: () =>
      apiFetch<{
        settings: {
          aiProvider: "gemini" | "mock";
          userDailyGenCap: number;
          globalDailyCostUsd: number;
          featureFlags: Record<string, boolean>;
        };
      }>("/admin/settings", { token: accessToken }),
  });

  if (!isAllowed) {
    return (
      <main className="mx-auto max-w-xl px-4 py-12">
        <Card className="p-6 text-center">
          <h1 className="text-xl font-bold">Admin &amp; Editor Access Required</h1>
          <p className="mt-2 text-xs text-muted-foreground">
            Sign in with an authorized admin or editor account.
          </p>
          <Button asChild className="mt-4">
            <Link href="/login">Sign In</Link>
          </Button>
        </Card>
      </main>
    );
  }

  const notify = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner(null), 3500);
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6 px-4 py-8 pb-24">
      <div className="wayfind-ink-band border-2 border-border p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-hero-accent">
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span>Admin &amp; Data Operations Console</span>
            </div>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-hero-muted">
              India Places Governance, Curation Waves 1 to 5 &amp; AI Monitor
            </h1>
          </div>
          <Badge variant="tier1">{user?.role.toUpperCase()}</Badge>
        </div>
      </div>

      {statusBanner && (
        <div
          role="status"
          className="border-2 border-success-border bg-success-surface px-4 py-2.5 text-xs font-bold text-success-foreground"
        >
          {statusBanner}
        </div>
      )}

      {/* Queue Navigation Tabs */}
      <div
        role="tablist"
        aria-label="Admin console sections"
        className="flex flex-wrap gap-1.5 border-2 border-border bg-surface-muted p-1.5"
      >
        {(
          [
            ["overview", "Analytics & AI Costs"],
            ["places", "Place CRUD & Verify"],
            ["imports", "Import Jobs"],
            ["duplicates", "Duplicate Merge"],
            ["reports", "Error Reports"],
            ["waves", "Waves 1 to 5 Queue"],
            ["rates", "Rate Tables"],
            ["curated", "Curated Builder"],
            ["moderation", "Moderation"],
            ["flags", "Feature Flags"],
          ] as Array<[AdminTab, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`cursor-pointer border-2 px-3 py-1.5 text-xs font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
              tab === id
                ? "border-border bg-primary text-primary-foreground"
                : "border-transparent text-muted-foreground hover:bg-surface hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* 1. Overview & AI Cost Monitor */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Places in DB</span>
                <Database className="h-4 w-4 text-link" aria-hidden="true" />
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums">
                {analytics?.placesTotal ?? 0}
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Users / Trips</span>
                <Activity className="h-4 w-4 text-accent-text" aria-hidden="true" />
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums">
                {analytics?.usersTotal ?? 0} / {analytics?.tripsTotal ?? 0}
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Open Reports</span>
                <AlertTriangle className="h-4 w-4 text-warning" aria-hidden="true" />
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums">
                {analytics?.openReports ?? 0}
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>Pending Reviews</span>
                <Flag className="h-4 w-4 text-destructive-text" aria-hidden="true" />
              </div>
              <div className="mt-2 text-2xl font-bold tabular-nums">
                {analytics?.pendingReviews ?? 0}
              </div>
            </Card>
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>AI Spend / Tokens</span>
                <DollarSign className="h-4 w-4 text-success" aria-hidden="true" />
              </div>
              <div className="mt-2 text-xl font-bold tabular-nums">
                ${(aiCosts?.summary.totalCostUsd ?? 0).toFixed(4)}
              </div>
              <div className="text-[11px] tabular-nums text-muted-foreground">
                {(aiCosts?.summary.totalTokens ?? 0).toLocaleString()} tokens
              </div>
            </Card>
          </div>

          <div className="grid gap-4 md:grid-cols-2">
            <Card className="space-y-2 p-5">
              <h2 className="text-sm font-bold">Coverage by Wave (1 to 5)</h2>
              {(analytics?.byWave ?? []).map((w) => (
                <div
                  key={w._id}
                  className="flex justify-between border-2 border-border bg-surface-muted px-3 py-2 text-xs"
                >
                  <span>Wave {w._id}</span>
                  <strong className="tabular-nums">{w.count} places</strong>
                </div>
              ))}
            </Card>
            <Card className="space-y-2 p-5">
              <h2 className="text-sm font-bold">Recent AI Generation Logs</h2>
              {(aiCosts?.recentLogs ?? []).slice(0, 6).map((l) => (
                <div
                  key={l._id}
                  className="flex justify-between border-2 border-border bg-surface-muted px-3 py-2 text-xs tabular-nums"
                >
                  <span>
                    {l.stateCode} ({l.provider})
                  </span>
                  <span>
                    {l.tokensUsed} tok, {l.latencyMs}ms
                  </span>
                </div>
              ))}
            </Card>
          </div>
        </div>
      )}

      {/* 2. Place CRUD & Verification */}
      {tab === "places" && (
        <div className="space-y-4">
          <Card className="space-y-3 p-5">
            <h2 className="text-sm font-bold">Create Polygon-Validated Indian Place</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await apiFetch("/admin/places", {
                  method: "POST",
                  token: accessToken,
                  body: JSON.stringify({
                    nameEn: newPlaceName,
                    type: newPlaceType,
                    coordinates: [Number(newPlaceLng), Number(newPlaceLat)],
                    description: newPlaceDesc,
                    verificationTier: "tier1_hero",
                  }),
                });
                setNewPlaceName("");
                setNewPlaceDesc("");
                qc.invalidateQueries({ queryKey: ["admin-places"] });
                notify("Place created and validated against India polygon.");
              }}
              className="grid gap-3 md:grid-cols-5"
            >
              <Input
                required
                value={newPlaceName}
                onChange={(e) => setNewPlaceName(e.target.value)}
                placeholder="Place name"
                aria-label="Place name"
              />
              <select
                aria-label="Place type"
                value={newPlaceType}
                onChange={(e) => setNewPlaceType(e.target.value)}
                className="h-10 cursor-pointer rounded-none border-2 border-border bg-surface px-3 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <option value="heritage">Heritage</option>
                <option value="temple_pilgrimage">Pilgrimage</option>
                <option value="wildlife">Wildlife</option>
                <option value="fort_palace">Fort/Palace</option>
                <option value="museum">Museum</option>
                <option value="nature">Nature</option>
              </select>
              <Input
                value={newPlaceLng}
                onChange={(e) => setNewPlaceLng(e.target.value)}
                placeholder="Longitude"
                aria-label="Longitude"
              />
              <Input
                value={newPlaceLat}
                onChange={(e) => setNewPlaceLat(e.target.value)}
                placeholder="Latitude"
                aria-label="Latitude"
              />
              <Button type="submit">
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>Create Place</span>
              </Button>
              <Input
                value={newPlaceDesc}
                onChange={(e) => setNewPlaceDesc(e.target.value)}
                placeholder="Verified description"
                aria-label="Verified description"
                className="md:col-span-5"
              />
            </form>
          </Card>

          <Card className="space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold">Places Directory &amp; Verification</h2>
              <Input
                value={placeSearch}
                onChange={(e) => setPlaceSearch(e.target.value)}
                placeholder="Search places..."
                aria-label="Search places in directory"
                className="max-w-xs"
              />
            </div>
            <div className="space-y-2 text-xs">
              {(placesList?.items ?? []).slice(0, 20).map((p) => (
                <div
                  key={p._id}
                  className="flex flex-wrap items-center justify-between gap-2 border-2 border-border bg-surface-muted p-3"
                >
                  <div>
                    <span className="font-bold">{p.name.en}</span> ({p.stateCode}, {p.districtSlug}
                    )
                    <div className="text-muted-foreground">
                      Wave {p.curationWave}, {p.verificationTier}, {p.verificationStatus}
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await apiFetch(`/admin/places/${p._id}`, {
                          method: "PATCH",
                          token: accessToken,
                          body: JSON.stringify({
                            verificationTier: "tier1_hero",
                            verificationStatus: "verified",
                          }),
                        });
                        qc.invalidateQueries({ queryKey: ["admin-places"] });
                        notify(`Verified ${p.name.en} as Tier 1 Hero.`);
                      }}
                    >
                      Verify Tier 1
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={async () => {
                        await apiFetch(`/admin/places/${p._id}`, {
                          method: "DELETE",
                          token: accessToken,
                        });
                        qc.invalidateQueries({ queryKey: ["admin-places"] });
                        notify(`Archived ${p.name.en}.`);
                      }}
                    >
                      Archive
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* 3. Import Jobs */}
      {tab === "imports" && (
        <Card className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold">OSM / Overpass Import-Job Dashboard</h2>
            <div className="flex items-center gap-2">
              <Input
                value={importIso}
                onChange={(e) => setImportIso(e.target.value)}
                className="w-24"
                placeholder="IN-TN"
                aria-label="ISO 3166-2 state code"
              />
              <Input
                value={importCode}
                onChange={(e) => setImportCode(e.target.value)}
                className="w-20"
                placeholder="TN"
                aria-label="State short code"
              />
              <Button
                size="sm"
                onClick={async () => {
                  await apiFetch("/admin/imports/run", {
                    method: "POST",
                    token: accessToken,
                    body: JSON.stringify({
                      stateIsoCode: importIso,
                      stateCode: importCode,
                      limit: 15,
                    }),
                  });
                  qc.invalidateQueries({ queryKey: ["admin-imports"] });
                  notify(`Queued import job for ${importIso}.`);
                }}
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Run Import</span>
              </Button>
            </div>
          </div>
          <div className="space-y-2 text-xs">
            {(importsList?.items ?? []).map((job) => (
              <div
                key={job._id}
                className="flex flex-wrap items-center justify-between gap-2 border-2 border-border bg-surface-muted p-3"
              >
                <span className="flex items-center gap-2">
                  <strong>{job.pipeline}</strong>
                  <span>({job.stateIsoCode})</span>
                  <Badge variant="outline">{job.status}</Badge>
                </span>
                <span className="tabular-nums">
                  +{job.stats.inserted} inserted, {job.stats.updated} updated,{" "}
                  {job.stats.rejectedPolygon} rejected
                </span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 4. Duplicate Merge */}
      {tab === "duplicates" && (
        <Card className="space-y-3 p-5">
          <h2 className="text-sm font-bold">Duplicate Place Merge Queue</h2>
          {(duplicatesList?.items ?? []).length === 0 ? (
            <p className="text-xs text-muted-foreground">No pending duplicates detected.</p>
          ) : (
            duplicatesList!.items.map((dup) => (
              <div
                key={dup._id}
                className="flex flex-wrap items-center justify-between gap-2 border-2 border-border bg-surface-muted p-3 text-xs"
              >
                <div className="flex flex-wrap items-center gap-1.5">
                  <strong>{dup.primaryPlaceId?.name?.en}</strong>
                  <ArrowLeftRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
                  <strong>{dup.duplicatePlaceId?.name?.en}</strong>
                  <span className="tabular-nums text-muted-foreground">
                    ({Math.round(dup.similarityScore * 100)}% match, {dup.distanceMeters}m)
                  </span>
                </div>
                <Button
                  size="sm"
                  onClick={async () => {
                    await apiFetch(`/admin/duplicates/${dup._id}/merge`, {
                      method: "POST",
                      token: accessToken,
                    });
                    qc.invalidateQueries({ queryKey: ["admin-duplicates"] });
                    notify("Merged duplicate place into canonical record.");
                  }}
                >
                  Merge Duplicate
                </Button>
              </div>
            ))
          )}
        </Card>
      )}

      {/* 5. Error-Report Queue */}
      {tab === "reports" && (
        <Card className="space-y-3 p-5">
          <h2 className="text-sm font-bold">Community Error-Report Queue</h2>
          {(reportsList?.items ?? []).length === 0 ? (
            <p className="text-xs text-muted-foreground">No open error reports.</p>
          ) : (
            reportsList!.items.map((rep) => (
              <div
                key={rep._id}
                className="flex flex-wrap items-center justify-between gap-2 border-2 border-border bg-surface-muted p-3 text-xs"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <strong>{rep.placeId?.name?.en ?? "Place"}</strong>
                    <span>Field:</span>
                    <code>{rep.field}</code>
                    <ArrowRight className="h-3 w-3 text-muted-foreground" aria-hidden="true" />
                    <span className="font-bold">{rep.suggestedValue}</span>
                  </div>
                  {rep.note && <p className="mt-1 text-muted-foreground">{rep.note}</p>}
                </div>
                <div className="flex gap-1.5">
                  <Button
                    size="sm"
                    onClick={async () => {
                      await apiFetch(`/admin/error-reports/${rep._id}`, {
                        method: "PATCH",
                        token: accessToken,
                        body: JSON.stringify({
                          status: "resolved",
                          resolutionNote: "Verified and updated",
                        }),
                      });
                      qc.invalidateQueries({ queryKey: ["admin-reports"] });
                      notify("Report resolved.");
                    }}
                  >
                    Resolve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await apiFetch(`/admin/error-reports/${rep._id}`, {
                        method: "PATCH",
                        token: accessToken,
                        body: JSON.stringify({
                          status: "rejected",
                          resolutionNote: "Could not verify",
                        }),
                      });
                      qc.invalidateQueries({ queryKey: ["admin-reports"] });
                    }}
                  >
                    Reject
                  </Button>
                </div>
              </div>
            ))
          )}
        </Card>
      )}

      {/* 6. Tier-Promotion Queue by Wave 1-5 */}
      {tab === "waves" && (
        <Card className="space-y-3 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-1.5 text-sm font-bold">
              <Layers className="h-4 w-4 text-link" aria-hidden="true" />
              <span>Tier-Promotion Queue by Wave (1 to 5)</span>
            </h2>
            <div className="flex flex-wrap gap-1">
              {["1", "2", "3", "4", "5"].map((w) => (
                <Button
                  key={w}
                  size="sm"
                  variant={waveFilter === w ? "primary" : "outline"}
                  onClick={() => setWaveFilter(w)}
                >
                  Wave {w}
                </Button>
              ))}
            </div>
          </div>
          <div className="space-y-2 text-xs">
            {(waveList?.items ?? []).slice(0, 20).map((p) => (
              <div
                key={p._id}
                className="flex flex-wrap items-center justify-between gap-2 border-2 border-border bg-surface-muted p-3"
              >
                <div className="flex flex-wrap items-center gap-2">
                  <strong>{p.name.en}</strong>
                  <span>({p.stateCode})</span>
                  <Badge variant="outline">{p.verificationTier}</Badge>
                </div>
                <Button
                  size="sm"
                  onClick={async () => {
                    await apiFetch(`/admin/tier-promotions/${p._id}/promote`, {
                      method: "POST",
                      token: accessToken,
                      body: JSON.stringify({ targetTier: "tier1_hero" }),
                    });
                    qc.invalidateQueries({ queryKey: ["admin-waves"] });
                    notify(`Promoted ${p.name.en} to Tier 1 Hero.`);
                  }}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Promote to Tier 1</span>
                </Button>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 7. Rate-Table Editor */}
      {tab === "rates" && (
        <Card className="space-y-3 p-5">
          <h2 className="text-sm font-bold">INR Cost Rate-Table Editor</h2>
          <div className="space-y-2 text-xs">
            {(ratesList?.items ?? []).slice(0, 18).map((r) => (
              <div
                key={r._id}
                className="flex flex-wrap items-center justify-between gap-2 border-2 border-border bg-surface-muted p-3 tabular-nums"
              >
                <span>
                  <strong>{r.cityTier}</strong> ({r.season}, {r.travelStyle}): Stay ₹
                  {r.stayPerNightInr.low} to ₹{r.stayPerNightInr.high} | Food ₹{r.foodPerDayInr.low}{" "}
                  to ₹{r.foodPerDayInr.high}
                </span>
                {user?.role === "admin" && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={async () => {
                      await apiFetch(`/cost/rates/${r._id}`, {
                        method: "PATCH",
                        token: accessToken,
                        body: JSON.stringify({
                          stayPerNightInr: {
                            low: r.stayPerNightInr.low + 50,
                            high: r.stayPerNightInr.high + 50,
                          },
                        }),
                      });
                      qc.invalidateQueries({ queryKey: ["admin-rates"] });
                      notify("Updated INR rate row.");
                    }}
                  >
                    +₹50 Stay Baseline
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* 8. Curated-Trip Builder */}
      {tab === "curated" && (
        <Card className="space-y-3 p-5">
          <h2 className="text-sm font-bold">Curated-Trip Builder</h2>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ids = curatedPlaceIds
                .split(",")
                .map((s) => s.trim())
                .filter(Boolean);
              const fallbackIds =
                ids.length > 0 ? ids : (placesList?.items.slice(0, 3).map((p) => p._id) ?? []);
              await apiFetch("/admin/curated-trips", {
                method: "POST",
                token: accessToken,
                body: JSON.stringify({
                  title: curatedTitle,
                  stateCode: curatedState,
                  durationBucket: "weekend",
                  daysCount: 2,
                  theme: "heritage",
                  summary: curatedSummary,
                  placeIds: fallbackIds,
                }),
              });
              setCuratedTitle("");
              setCuratedSummary("");
              notify("Published new curated circuit.");
            }}
            className="grid gap-3 md:grid-cols-3"
          >
            <Input
              required
              value={curatedTitle}
              onChange={(e) => setCuratedTitle(e.target.value)}
              placeholder="Curated trip title"
              aria-label="Curated trip title"
            />
            <Input
              required
              value={curatedState}
              onChange={(e) => setCuratedState(e.target.value)}
              placeholder="State code (e.g. TN)"
              aria-label="Curated trip state code"
            />
            <Input
              value={curatedPlaceIds}
              onChange={(e) => setCuratedPlaceIds(e.target.value)}
              placeholder="Place IDs (comma separated or auto)"
              aria-label="Curated trip place IDs"
            />
            <Input
              required
              minLength={10}
              value={curatedSummary}
              onChange={(e) => setCuratedSummary(e.target.value)}
              placeholder="Circuit summary"
              aria-label="Curated trip summary"
              className="md:col-span-2"
            />
            <Button type="submit">Publish Curated Trip</Button>
          </form>
        </Card>
      )}

      {/* 9. Moderation Queue (Reviews & Trips) */}
      {tab === "moderation" && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="space-y-3 p-5">
            <h2 className="text-sm font-bold">Pending Reviews &amp; Photos</h2>
            {(reviewsList?.items ?? []).length === 0 ? (
              <p className="text-xs text-muted-foreground">No pending reviews.</p>
            ) : (
              reviewsList!.items.map((rev) => (
                <div
                  key={rev._id}
                  className="space-y-2 border-2 border-border bg-surface-muted p-3 text-xs"
                >
                  <div>
                    <strong>{rev.placeId?.name?.en}</strong> by {rev.userName} ({rev.rating}/5)
                    <p className="mt-1 text-muted-foreground">{rev.comment}</p>
                  </div>
                  <div className="flex gap-1.5">
                    <Button
                      size="sm"
                      onClick={async () => {
                        await apiFetch(`/admin/reviews/${rev._id}`, {
                          method: "PATCH",
                          token: accessToken,
                          body: JSON.stringify({ status: "approved" }),
                        });
                        qc.invalidateQueries({ queryKey: ["admin-reviews"] });
                        notify("Review approved.");
                      }}
                    >
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={async () => {
                        await apiFetch(`/admin/reviews/${rev._id}`, {
                          method: "PATCH",
                          token: accessToken,
                          body: JSON.stringify({ status: "rejected" }),
                        });
                        qc.invalidateQueries({ queryKey: ["admin-reviews"] });
                      }}
                    >
                      Reject
                    </Button>
                  </div>
                </div>
              ))
            )}
          </Card>

          <Card className="space-y-3 p-5">
            <h2 className="text-sm font-bold">Generated Trips Moderation</h2>
            {(tripsModList?.items ?? []).map((t) => (
              <div
                key={t._id}
                className="flex items-center justify-between gap-2 border-2 border-border bg-surface-muted p-3 text-xs"
              >
                <span>
                  <strong>{t.title}</strong> ({t.stateCode}){" "}
                  {t.isFlagged && (
                    <Badge variant="outline" className="ml-1">
                      Flagged
                    </Badge>
                  )}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={async () => {
                    await apiFetch(`/admin/trips/${t._id}/moderate`, {
                      method: "PATCH",
                      token: accessToken,
                      body: JSON.stringify({ isFlagged: !t.isFlagged }),
                    });
                    qc.invalidateQueries({ queryKey: ["admin-trips-mod"] });
                  }}
                >
                  {t.isFlagged ? "Unflag" : "Flag"}
                </Button>
              </div>
            ))}
          </Card>
        </div>
      )}

      {/* 10. Feature Flags & AI Provider Caps */}
      {tab === "flags" && settingsData?.settings && (
        <Card className="space-y-4 p-5">
          <h2 className="flex items-center gap-1.5 text-sm font-bold">
            <Sliders className="h-4 w-4 text-link" aria-hidden="true" />
            <span>Feature Flags &amp; AI Provider Settings</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {(["gemini", "mock"] as const).map((prov) => (
              <Button
                key={prov}
                size="sm"
                variant={settingsData.settings.aiProvider === prov ? "saffron" : "outline"}
                disabled={user?.role !== "admin"}
                onClick={async () => {
                  await apiFetch("/admin/settings", {
                    method: "PATCH",
                    token: accessToken,
                    body: JSON.stringify({ aiProvider: prov }),
                  });
                  qc.invalidateQueries({ queryKey: ["admin-settings"] });
                  notify(`AI provider switched to ${prov}.`);
                }}
              >
                AI Provider: {prov}
              </Button>
            ))}
          </div>
          <div className="grid gap-2 text-xs sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(settingsData.settings.featureFlags).map(([flag, val]) => (
              <button
                key={flag}
                type="button"
                disabled={user?.role !== "admin"}
                onClick={async () => {
                  await apiFetch("/admin/settings", {
                    method: "PATCH",
                    token: accessToken,
                    body: JSON.stringify({ featureFlags: { [flag]: !val } }),
                  });
                  qc.invalidateQueries({ queryKey: ["admin-settings"] });
                }}
                className="flex cursor-pointer items-center justify-between border-2 border-border bg-surface-muted px-4 py-3 font-bold transition-colors duration-150 hover:bg-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              >
                <span>{flag}</span>
                <Badge variant={val ? "tier1" : "tier3"}>{val ? "ON" : "OFF"}</Badge>
              </button>
            ))}
          </div>
        </Card>
      )}
    </main>
  );
}
