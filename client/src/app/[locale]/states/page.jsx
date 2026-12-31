import { STATES_AND_UTS } from "@bharatyatra/shared";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
export const dynamic = "force-dynamic";
export const metadata = {
    title: "All States & Union Territories of India",
    description: "Browse every Indian state and union territory with district coverage and verified travel guides.",
};
const REGION_LABELS = {
    1: "South India",
    2: "West India",
    3: "North & Central India",
    4: "East & Northeast India",
    5: "Himalayan UTs & Islands",
};
export default async function StatesDirectoryPage() {
    let states = [];
    let totalDistricts = 0;
    try {
        const res = await apiFetch("/geo/states", { revalidate: 3600 });
        states = res.items;
        totalDistricts = res.totalActiveDistricts;
    }
    catch {
        // Build-time fallback to canonical 36 States & UTs
        states = STATES_AND_UTS.map((s) => ({
            code: s.code,
            slug: s.slug,
            name: { en: s.name },
            kind: s.kind,
            curationWave: s.wave,
            capital: s.capital,
            districtCount: 0,
        }));
    }
    return (<main className="bg-[var(--cream)] px-[var(--edge)] py-[clamp(48px,7vh,90px)] text-[var(--ink)]">
      <div className="ditto-sec-head border-b border-[#d9c9ac] pb-10">
        <p className="kicker">Destinations</p>
        <h1 className="col-span-12 font-serif text-[clamp(42px,6vw,84px)] font-light leading-[1.02] md:col-span-8">
          All {states.length || 36} States &amp; <em>Union Territories</em>
        </h1>
        <p className="col-span-12 font-light leading-[1.7] text-[var(--ink-soft)] md:col-span-4">
          {totalDistricts > 0
            ? `Explore ${totalDistricts} districts across India, organized by region with verified places and practical travel notes.`
            : "Explore states and union territories across India with verified places and practical travel notes."}
        </p>
      </div>

      <div className="mb-10 flex flex-wrap items-center justify-between gap-3 rounded-full border border-[#d9c9ac] bg-[var(--cream-2)] px-5 py-2.5 text-xs text-[var(--ink-soft)]">
        <p>
          Boundary Notice: Administrative boundary polygons are flagged for Survey of India review
          prior to public production launch.
        </p>
        <div className="flex shrink-0 flex-wrap items-center gap-4">
          <a
            href="/add-place"
            className="font-medium uppercase tracking-[0.14em] text-[#8f3d1a] underline underline-offset-4 hover:text-[#211a13]"
          >
            + Add Missing Place
          </a>
          <a
            href="/coverage"
            className="font-medium uppercase tracking-[0.14em] text-[#8f3d1a] underline underline-offset-4 hover:text-[#211a13]"
          >
            Coverage Dashboard →
          </a>
        </div>
      </div>

      <div className="space-y-12">
      {[1, 2, 3, 4, 5].map((wave) => {
            const group = states.filter((s) => s.curationWave === wave);
            if (group.length === 0)
                return null;
            return (<section key={wave} className="space-y-5">
            <h2 className="font-serif text-3xl font-normal text-[var(--ink)]">{REGION_LABELS[wave]}</h2>
            <div className="grid gap-5 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
              {group.map((s) => (<a key={s.code} href={`/states/${s.slug}`} className="block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
                  <Card className="h-full transition-colors duration-150 hover:bg-surface-muted">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between gap-2">
                        <Badge variant="outline">
                          {s.kind === "state" ? "State" : "Union Territory"}
                        </Badge>
                        <span className="text-xs font-bold text-muted-foreground">{s.code}</span>
                      </div>
                      <h3 className="mt-2 text-lg font-bold">{s.name.en}</h3>
                      {(() => {
                        const showTamil = s.code === "TN" || s.code === "PY";
                        const localNames = [showTamil ? s.name.ta : null, s.name.hi].filter(Boolean);
                        return localNames.length > 0 ? (
                          <p className="text-xs text-muted-foreground">{localNames.join(" / ")}</p>
                        ) : null;
                      })()}
                      <p className="mt-2 text-xs text-muted-foreground">
                        Capital: {s.capital} | {s.districtCount ?? 0} districts
                      </p>
                    </CardContent>
                  </Card>
                </a>))}
            </div>
          </section>);
        })}
      </div>
    </main>);
}
