import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Curated India Circuits (Half-Day to 30-Day Routes)",
  description:
    "Ready-to-follow itineraries across Indian states and union territories with transparent INR budget ranges.",
};

export default async function CuratedTripsPage() {
  let items = [];
  try {
    const res = await apiFetch("/trips/curated", { revalidate: 3600 });
    items = res.items ?? [];
  } catch {
    // Graceful fallback if API unavailable during static build
  }

  return (
    <main className="bg-[var(--cream)] px-[var(--edge)] py-[clamp(48px,7vh,90px)] text-[var(--ink)]">
      <div className="ditto-sec-head border-b border-[#d9c9ac] pb-10">
        <p className="kicker">Journeys</p>
        <h1 className="col-span-12 font-serif text-[clamp(42px,6vw,84px)] font-light leading-[1.02] md:col-span-8">
          Routes worth <em>the road</em>
        </h1>
        <p className="col-span-12 font-light leading-[1.7] text-[var(--ink-soft)] md:col-span-4">
          {items.length > 0
            ? `${items.length} curated circuits across India with verified stops, transit times, and transparent INR per-person cost ranges.`
            : "Curated circuits across every Indian state and union territory with transparent INR cost ranges."}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-[22px] border border-[#ddcdaa] bg-[var(--cream-2)] p-10 text-center">
          <p className="font-serif text-3xl font-light italic">
            Circuits are loading from the route library.
          </p>
          <Link href="/planner" className="ditto-btn mt-6 inline-flex">
            Build a custom itinerary <span className="arr">→</span>
          </Link>
        </div>
      ) : (
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((trip) => {
            const stopNames = (trip.days ?? [])
              .flatMap((d) => d.stops ?? [])
              .map((s) => s.name)
              .slice(0, 3);
            return (
              <Link
                key={trip._id}
                href={`/trips/${trip.slug}`}
                className="group flex flex-col justify-between rounded-[22px] border border-[#ddcdaa] bg-[var(--cream-2)] p-6 transition-colors hover:border-[var(--copper)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--copper)]"
              >
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-[var(--copper-deep)]">
                    <span>{trip.stateName}</span>
                    <span className="text-[var(--ink-soft)]">
                      {trip.days?.length ?? 0} days · {trip.theme.replace(/_/g, " ")}
                    </span>
                  </div>
                  <h2 className="mt-3 font-serif text-3xl font-normal leading-tight text-[var(--ink)]">
                    {trip.title}
                  </h2>
                  <p className="mt-2.5 line-clamp-3 text-sm font-light leading-relaxed text-[var(--ink-soft)]">
                    {trip.summary}
                  </p>
                  {stopNames.length > 0 && (
                    <p className="mt-3 text-xs uppercase tracking-[0.14em] text-[var(--ink-soft)]">
                      {stopNames.join(" → ")}
                    </p>
                  )}
                </div>

                <div className="mt-6 flex items-baseline justify-between border-t border-[#d3bf98] pt-4">
                  <span className="text-sm font-medium tabular-nums text-[var(--ink)]">
                    ₹{trip.costEstimate.perPerson.low.toLocaleString("en-IN")} – ₹
                    {trip.costEstimate.perPerson.high.toLocaleString("en-IN")} / person
                  </span>
                  <span className="text-xs font-medium uppercase tracking-[0.18em] text-[var(--copper-deep)] transition-transform group-hover:translate-x-1">
                    Open →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </main>
  );
}
