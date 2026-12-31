import { apiFetch } from "@/lib/api";
import { FestivalsExplorer } from "@/components/festivals/FestivalsExplorer";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "India Festivals, Religion, Culture & Traditions Calendar",
  description:
    "Explore India's religious celebrations, cultural festivals, folk traditions, harvest gatherings, and tribal fairs with seasonal travel and INR cost notes.",
};

export default async function FestivalsPage() {
  let items = [];
  try {
    const res = await apiFetch("/festivals", { cache: "no-store" });
    items = Array.isArray(res?.items) ? res.items : [];
  } catch {
    items = [];
  }

  return (
    <main className="space-y-10 bg-[var(--cream)] px-[var(--edge)] py-[clamp(48px,7vh,90px)] text-[var(--ink)]">
      <div className="ditto-sec-head border-b border-[#d9c9ac] pb-10">
        <p className="kicker">Stories &amp; Calendar</p>
        <h1 className="col-span-12 font-serif text-[clamp(42px,6vw,84px)] font-light leading-[1.02] md:col-span-8">
          Festivals, culture &amp; <em>traditions</em>
        </h1>
        <p className="col-span-12 font-light leading-[1.7] text-[var(--ink-soft)] md:col-span-4">
          Time journeys around India&apos;s living religions, folk arts, harvest feasts, tribal
          gatherings, and long weekends — with crowd and seasonal INR notes.
        </p>
      </div>

      <FestivalsExplorer items={items} />
    </main>
  );
}
