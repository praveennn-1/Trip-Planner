import type { Metadata } from "next";
import { Link } from "@/i18n/navigation";
import { apiFetch, type StateUtItem } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "All States & Union Territories of India",
  description:
    "Browse every Indian state and union territory with district coverage and verified travel guides.",
};

const REGION_LABELS: Record<number, string> = {
  1: "South India",
  2: "West India",
  3: "North & Central India",
  4: "East & Northeast India",
  5: "Himalayan UTs & Islands",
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
      <div className="border-b-2 border-rule pb-5">
        <h1 className="text-3xl font-bold tracking-tight">
          {states.length > 0
            ? `All ${states.length} States & Union Territories of India`
            : "States & Union Territories of India"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {totalDistricts > 0
            ? `Explore ${totalDistricts} districts across India, organized by region with verified places and practical travel notes.`
            : "Explore states and union territories across India with verified places and practical travel notes."}
        </p>
        <p className="mt-3 border-2 border-warning-border bg-warning-surface px-3 py-2 text-xs text-warning-foreground">
          Boundary Notice: Administrative boundary polygons are flagged for Survey of India review
          prior to public production launch.
        </p>
      </div>

      {[1, 2, 3, 4, 5].map((wave) => {
        const group = states.filter((s) => s.curationWave === wave);
        if (group.length === 0) return null;
        return (
          <section key={wave} className="space-y-3">
            <h2 className="text-xl font-bold">{REGION_LABELS[wave]}</h2>
            <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {group.map((s) => (
                <Link
                  key={s.code}
                  href={`/states/${s.slug}`}
                  className="block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <Card className="h-full transition-colors duration-150 hover:bg-surface-muted">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline">
                          {s.kind === "state" ? "State" : "Union Territory"}
                        </Badge>
                        <span className="text-xs font-bold text-muted-foreground">{s.code}</span>
                      </div>
                      <h3 className="mt-2 text-lg font-bold">{s.name.en}</h3>
                      {(s.name.ta || s.name.hi) && (
                        <p className="text-xs text-muted-foreground">
                          {[s.name.ta, s.name.hi].filter(Boolean).join(" / ")}
                        </p>
                      )}
                      <p className="mt-2 text-xs text-muted-foreground">
                        Capital: {s.capital} | {s.districtCount ?? 0} districts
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
