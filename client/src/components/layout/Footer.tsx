import { Link } from "@/i18n/navigation";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-border-subtle bg-surface pb-24 pt-10 text-xs text-text-secondary md:pb-10">
      <div className="mx-auto grid max-w-7xl gap-6 px-4 md:grid-cols-3">
        <div>
          <p className="text-sm font-bold text-text-primary">BharatYatra</p>
          <p className="mt-2 leading-relaxed">
            India-only domestic tourism platform covering all 28 states and 8 union territories.
            Unknown fees, hours, and permits are explicitly marked Unverified — never fabricated.
          </p>
        </div>
        <div>
          <p className="font-semibold text-text-primary">Data Sources & Licenses</p>
          <ul className="mt-2 space-y-1">
            <li>Map & POI data: © OpenStreetMap contributors (ODbL 1.0)</li>
            <li>Descriptions & media: Wikidata (CC0) · Wikipedia / Wikimedia Commons (CC BY-SA 4.0)</li>
            <li>Weather: Open-Meteo (CC BY 4.0) · Heritage: UNESCO WHC & ASI</li>
            <li className="text-amber-700 dark:text-amber-300">
              Boundary dataset flagged for Survey of India legal review prior to public launch.
            </li>
          </ul>
        </div>
        <div>
          <p className="font-semibold text-text-primary">Explore & Governance</p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link href="/states" className="hover:underline">28 States & 8 UTs</Link>
            <Link href="/trips" className="hover:underline">Curated Trips</Link>
            <Link href="/from-my-city" className="hover:underline">Trips From My City</Link>
            <Link href="/festivals" className="hover:underline">Festivals</Link>
            <Link href="/planner" className="hover:underline">AI Trip Planner</Link>
            <Link href="/admin" className="hover:underline">Admin Console</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
