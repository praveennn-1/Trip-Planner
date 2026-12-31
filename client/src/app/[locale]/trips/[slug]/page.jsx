import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";
import { IndiaMapLibre } from "@/components/map/IndiaMapLibre";
import { CostBreakdownPanel } from "@/components/trips/CostBreakdownPanel";

export const revalidate = 3600;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  try {
    const { trip } = await apiFetch(`/trips/curated/${slug}`, { revalidate: 3600 });
    return {
      title: trip.title,
      description: trip.summary,
      alternates: { canonical: `/trips/${trip.slug}` },
    };
  } catch {
    return { title: "Curated Trip" };
  }
}

export default async function CuratedTripDetailPage({ params }) {
  const { slug } = await params;
  let trip;
  try {
    const res = await apiFetch(`/trips/curated/${slug}`, { revalidate: 3600 });
    trip = res.trip;
  } catch {
    notFound();
  }

  const pins = trip.days.flatMap((d) =>
    d.stops.map((s) => ({
      slug: s.slug,
      name: { en: s.name },
      type: s.type,
      stateCode: trip.stateCode,
      districtSlug: "",
      verificationTier: s.verificationTier,
      location: { coordinates: s.coordinates },
      dayNumber: d.dayNumber,
    })),
  );

  return (
    <main className="bg-[var(--cream)] px-[var(--edge)] py-[clamp(40px,6vh,72px)] text-[var(--ink)]">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 text-xs uppercase tracking-[0.2em] text-[var(--ink-soft)]">
        <Link href="/trips" className="hover:text-[var(--copper-deep)]">
          ← All Journeys
        </Link>
        <Link href={`/planner?state=${trip.stateCode}`} className="text-[var(--copper-deep)]">
          Customize in Trip Planner →
        </Link>
      </div>

      <section className="rounded-[24px] bg-[#0f1b2c] p-7 text-[#f7f0e3] md:p-12">
        <p className="text-xs font-medium uppercase tracking-[0.32em] text-[#eec39f]">
          {trip.stateName} · {trip.durationBucket.replace(/_/g, " ")} ·{" "}
          {trip.theme.replace(/_/g, " ")}
        </p>
        <h1 className="mt-3 font-serif text-[clamp(36px,5vw,68px)] font-light leading-[1.04]">
          {trip.title}
        </h1>
        <p className="mt-4 max-w-3xl text-base font-light leading-relaxed text-[#f7f0e3]/85">
          {trip.summary}
        </p>
        {trip.costEstimate?.perPerson && (
          <p className="mt-5 text-xs uppercase tracking-[0.2em] text-[#e8b48c]">
            Estimated ₹{trip.costEstimate.perPerson.low.toLocaleString("en-IN")} – ₹
            {trip.costEstimate.perPerson.high.toLocaleString("en-IN")} per person ·{" "}
            {trip.days.length} days · {pins.length} stops
          </p>
        )}
      </section>

      <div className="mt-10 grid gap-8 lg:grid-cols-12">
        <div className="min-w-0 space-y-5 lg:col-span-6">
          {trip.days.map((d) => (
            <div
              key={d.dayNumber}
              className="rounded-[22px] border border-[#ddcdaa] bg-[var(--cream-2)] p-6"
            >
              <div className="border-b border-[#d3bf98] pb-3">
                <p className="font-serif text-2xl italic text-[var(--copper-deep)]">
                  Day {d.dayNumber}
                </p>
                <h2 className="mt-0.5 font-serif text-2xl font-normal text-[var(--ink)]">
                  {d.theme}
                </h2>
              </div>

              <div className="mt-4 space-y-3">
                {d.stops.map((s) => (
                  <Link
                    key={s.slug}
                    href={`/places/${s.slug}`}
                    className="block rounded-[16px] border border-[#ddcdaa] bg-[var(--cream)] p-4 transition-colors hover:border-[var(--copper)]"
                  >
                    {s.transitFromPrev && (
                      <p className="mb-1 text-[11px] uppercase tracking-[0.16em] text-[var(--ink-soft)]">
                        Drive: {s.transitFromPrev.distanceKm} km (~
                        {s.transitFromPrev.durationMinutes} min)
                      </p>
                    )}
                    <div className="flex items-baseline justify-between gap-3">
                      <span className="font-serif text-xl font-normal text-[var(--ink)]">
                        {s.name}
                      </span>
                      <span className="text-[11px] uppercase tracking-[0.18em] text-[var(--copper-deep)]">
                        {s.type.replace(/_/g, " ")} →
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="min-w-0 space-y-6 lg:col-span-6">
          <div className="overflow-hidden rounded-[22px] border border-[#ddcdaa] bg-[var(--cream-2)] p-4">
            <IndiaMapLibre
              places={pins}
              center={pins[0]?.location.coordinates ?? [78.9629, 21.5937]}
              zoom={6.5}
              showRouteLine
              heightClass="h-[380px]"
            />
          </div>
          <CostBreakdownPanel cost={trip.costEstimate} />
        </div>
      </div>
    </main>
  );
}
