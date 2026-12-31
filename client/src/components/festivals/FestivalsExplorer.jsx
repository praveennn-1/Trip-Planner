"use client";

import { useMemo, useState } from "react";
import { ArrowRight, Calendar, Search } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const CATEGORY_TABS = ["All", "Religion", "Culture", "Tradition", "Harvest", "Tribal & Fair"];

export function FestivalsExplorer({ items = [] }) {
  const [activeCategory, setActiveCategory] = useState("All");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return items.filter((f) => {
      if (activeCategory !== "All" && (f.category || "Culture") !== activeCategory) {
        return false;
      }
      if (needle) {
        const hay = `${f.name || ""} ${f.category || ""} ${f.tradition || ""} ${f.highlight || ""} ${f.notes || ""} ${(f.stateCodes || []).join(" ")}`.toLowerCase();
        if (!hay.includes(needle)) return false;
      }
      return true;
    });
  }, [items, activeCategory, query]);

  return (
    <div className="space-y-8">
      {/* Category & Search Controls */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter by theme">
          {CATEGORY_TABS.map((cat) => {
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(cat)}
                className={`rounded-full border px-4 py-1.5 text-xs font-medium uppercase tracking-[0.14em] transition-colors ${
                  active
                    ? "border-[var(--copper)] bg-[var(--copper)] text-[#fdf6ea]"
                    : "border-[#c9b48d] bg-transparent text-[var(--ink)] hover:border-[var(--copper)]"
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--ink-soft)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search festival, faith, state…"
            aria-label="Search festivals and traditions"
            className="h-10 w-full rounded-full border border-[#c9b48d] bg-white pl-9 pr-4 text-sm text-[var(--ink)] placeholder:text-[var(--ink-soft)]/70 focus:outline-none focus:ring-2 focus:ring-[var(--copper)]"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-[20px] border border-[#ddcdaa] bg-[var(--cream-2)] p-8 text-center text-sm text-[var(--ink-soft)]">
          No festivals match &ldquo;{query}&rdquo; in {activeCategory}.
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filtered.map((f) => (
            <Card key={f._id || f.slug} className="h-full">
              <CardContent className="flex h-full flex-col justify-between p-5">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-accent-text" aria-hidden="true" />
                      <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-muted-foreground">
                        <span>{f.startDate}</span>
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        <span>{f.endDate}</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {f.isLongWeekend && <Badge variant="tier1">Long Weekend</Badge>}
                      <Badge variant="tier3">Crowd: {f.crowdImpact}</Badge>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8f3d1a]">
                    <span>{f.category || "Culture"}</span>
                    {f.tradition && (
                      <>
                        <span aria-hidden="true">|</span>
                        <span className="text-[var(--ink-soft)]">{f.tradition}</span>
                      </>
                    )}
                  </div>

                  <h2 className="mt-1.5 font-serif text-2xl font-normal text-[var(--ink)]">
                    {f.name}
                  </h2>
                  <p className="mt-1 text-xs text-muted-foreground">
                    States: {(f.stateCodes || []).join(", ")} | Cost season:{" "}
                    {(f.recommendedSeason || "shoulder").replace(/_/g, " ")}
                  </p>
                  {f.highlight && (
                    <p className="mt-2.5 text-sm leading-relaxed text-[var(--ink)]">
                      {f.highlight}
                    </p>
                  )}
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--ink-soft)]">{f.notes}</p>
                </div>

                <div className="mt-5">
                  <Button asChild size="sm" variant="outline">
                    <Link href={`/planner?state=${f.stateCodes?.[0] || "RJ"}&season=${f.recommendedSeason || "shoulder"}`}>
                      Plan for {f.stateCodes?.[0] || "India"}
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
