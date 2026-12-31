"use client";
import { Link, usePathname } from "@/i18n/navigation";
import { useAppStore } from "@/store/useAppStore";
export function Navbar() {
    const pathname = usePathname();
    const isHome = pathname === "/" || pathname === "";
    const darkMode = useAppStore((s) => s.darkMode);
    const toggleDarkMode = useAppStore((s) => s.toggleDarkMode);
    if (isHome) {
        return (<header className="absolute inset-x-0 top-0 z-30 bg-transparent">
        <nav aria-label="Main" className="ditto-nav !animate-none">
          <a className="ditto-wordmark" href="#top">
            GO<em>India</em>
          </a>
          <div className="ditto-nav-links">
            <a href="#destinations">Destinations</a>
            <Link href="/from-my-city">From my city</Link>
            <Link href="/planner">Planner</Link>
            <a href="#search">Search</a>
            <a href="#journeys">Journeys</a>
          </div>
          <div className="flex items-center justify-self-end gap-3">
            <button
              type="button"
              onClick={toggleDarkMode}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              className="rounded-full border border-[#f7f0e3]/45 bg-transparent px-3.5 py-2 text-[11px] uppercase tracking-[0.2em] text-[#f7f0e3] transition-colors hover:border-[#f7f0e3] hover:bg-[#f7f0e3]/15"
            >
              {darkMode ? "Light" : "Dark"}
            </button>
            <Link className="ditto-nav-cta" href="/planner">
              Start planning
            </Link>
          </div>
        </nav>
      </header>);
    }
    return (<header className="sticky top-0 z-30 border-b border-[#d9c9ac] bg-[#f7f0e3] text-[#211a13]">
      <nav aria-label="Main" className="ditto-nav !animate-none !py-4 !text-[#211a13]">
        <Link className="ditto-wordmark" href="/">
          GO<em className="!text-[#8f3d1a]">India</em>
        </Link>
        <div className="ditto-nav-links [&_a]:!text-[#211a13] [&_a:hover]:!text-[#8f3d1a]">
          <Link href="/states" aria-current={pathname.startsWith("/states") ? "page" : undefined}>Destinations</Link>
          <Link
            href="/from-my-city"
            aria-current={pathname.startsWith("/from-my-city") ? "page" : undefined}
          >
            From my city
          </Link>
          <Link href="/planner" aria-current={pathname.startsWith("/planner") ? "page" : undefined}>Planner</Link>
          <Link href="/#search">Search</Link>
          <Link href="/trips" aria-current={pathname.startsWith("/trips") ? "page" : undefined}>Journeys</Link>
        </div>
        <div className="flex items-center justify-self-end gap-3">
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            className="rounded-full border border-[#c9b48d] bg-transparent px-3.5 py-2 text-[11px] uppercase tracking-[0.2em] text-[#211a13] transition-colors hover:border-[#211a13] hover:bg-[#211a13] hover:text-[#f7f0e3]"
          >
            {darkMode ? "Light" : "Dark"}
          </button>
          <Link className="ditto-nav-cta !border-[#c9b48d] !text-[#211a13] hover:!border-[#211a13] hover:!bg-[#211a13] hover:!text-[#f7f0e3]" href="/planner">
            Start planning
          </Link>
        </div>
      </nav>
    </header>);
}
