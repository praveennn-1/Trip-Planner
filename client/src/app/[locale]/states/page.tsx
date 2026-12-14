import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { apiFetch, type StateUtItem } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All 28 States & 8 Union Territories of India",
  description:
    "Browse every Indian state and union territory with live district counts, curation waves, and verified places.",
};

const WAVE_LABELS: Record<number, string> = {
  1: "Wave 1 · South India",
  2: "Wave 2 · West India",
  3: "Wave 3 · North + Central India",
  4: "Wave 4 · East + Northeast India",
  5: "Wave 5 · Himalayan UTs + Islands",
};

export default async function StatesDirectoryPage() {
  let states: StateUtItem[] = [];
  let totalDistricts = 0;

  try {
    const res = await apiFetch<{
      totalActiveDistricts: number;
      items: StateUtItem[];
    }>("/geo/states", { revalidate: 3600 });
    states = res.items;
    totalDistricts = res.totalActiveDistricts;
  } catch {
    // Build-time fallback
  }

  return (
    <main className="mx-auto max-w-7xl space-y-8 px-4 py-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">
          All {states.length || 36} States & Union Territories of India
        </h1>
        <p className="mt-2 text-sm text-text-secondary">
          Live database coverage across {totalDistricts} editable districts. All regions are live at
          launch; curation waves govern editorial promotion from Tier 3 to Tier 1.
        </p>
        <p className="mt-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          Boundary Notice: Administrative boundary polygons are flagged for Survey of India legal
          review prior to public production launch.
        </p>
      </div>

      {[1, 2, 3, 4, 5].map((wave) => {
        const group = states.filter((s) => s.curationWave === wave);
        if (group.length === 0) return null;
        return (
          <section key={wave} className="space-y-3">
            <h2 className="text-xl font-bold">{WAVE_LABELS[wave]}</h2>
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {group.map((s) => (
                <Link key={s.code} href={`/states/${s.slug}`}>
                  <Card className="h-full transition hover:border-brand-saffron">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <Badge variant="outline">
                          {s.kind === "state" ? "State" : "Union Territory"}
                        </Badge>
                        <span className="text-xs font-bold text-text-secondary">{s.code}</span>
                      </div>
                      <h3 className="mt-2 text-lg font-bold">{s.name.en}</h3>
                      {(s.name.ta || s.name.hi) && (
                        <p className="text-xs text-text-secondary">
                          {[s.name.ta, s.name.hi].filter(Boolean).join(" · ")}
                        </p>
                      )}
                      <p className="mt-2 text-xs text-text-secondary">
                        Capital: {s.capital} · {s.districtCount ?? 0} districts
                      </p>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>
          </section>
        );
      })}
    </main>
  );
}
