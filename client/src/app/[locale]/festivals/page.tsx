import type { Metadata } from "next";
import { ArrowRight, Calendar } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "India Festival & Long-Weekend Planner",
  description:
    "Plan domestic trips around Indian festivals and long weekends with crowd and seasonal INR cost guidance.",
};

interface FestivalItem {
  _id: string;
  slug: string;
  name: string;
  stateCodes: string[];
  month: number;
  startDate: string;
  endDate: string;
  isLongWeekend: boolean;
  crowdImpact: string;
  recommendedSeason: string;
  notes: string;
}

export default async function FestivalsPage() {
  let items: FestivalItem[] = [];
  try {
    const res = await apiFetch<{ items: FestivalItem[] }>("/festivals", {
      revalidate: 3600,
    });
    items = res.items;
  } catch {
    // Build-time fallback
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-4 py-8">
      <div className="border-b-2 border-rule pb-5">
        <h1 className="text-3xl font-bold tracking-tight">Festival &amp; Long-Weekend Planner</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          Time domestic journeys around major Indian cultural festivals and long weekends, with
          clear seasonal INR cost warnings.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {items.map((f) => (
          <Card key={f._id} className="h-full">
            <CardContent className="p-5">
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
              <h2 className="mt-2 text-lg font-bold">{f.name}</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                States: {f.stateCodes.join(", ")} | Cost season:{" "}
                {f.recommendedSeason.replace(/_/g, " ")}
              </p>
              <p className="mt-2 text-sm text-foreground">{f.notes}</p>
              <div className="mt-4">
                <Button asChild size="sm" variant="outline">
                  <Link href={`/planner?state=${f.stateCodes[0]}&season=${f.recommendedSeason}`}>
                    Plan for {f.stateCodes[0]}
                  </Link>
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </main>
  );
}
