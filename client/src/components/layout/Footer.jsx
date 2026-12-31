"use client";
import { Link, usePathname } from "@/i18n/navigation";
export function Footer() {
    const pathname = usePathname();
    const isHome = pathname === "/" || pathname === "";
    return (<footer className="ditto-footer">
      <div className="ditto-foot-top">
        <div className="ditto-foot-brand">
          {isHome ? (<a href="#top" className="ditto-wordmark inline-block">
              GO<em>India</em>
            </a>) : (<Link href="/" className="ditto-wordmark inline-block">
              GO<em>India</em>
            </Link>)}
          <p className="plan">Plan India Smarter</p>
          <p>
            Journeys shaped around the hour, the season and the road — from first light on the
            ghats to last light on the ridges.
          </p>
        </div>

        <div className="ditto-foot-col">
          <h4>Explore</h4>
          <Link href={isHome ? "#destinations" : "/states"}>Destinations</Link>
          <Link href={isHome ? "#search" : "/#search"}>Search</Link>
          <Link href={isHome ? "#journeys" : "/trips"}>Journeys</Link>
        </div>

        <div className="ditto-foot-col">
          <h4>Plan</h4>
          <Link href="/planner">Trip Planner</Link>
          <Link href="/states">All 36 States &amp; UTs</Link>
          <Link href="/festivals">Seasonal stories</Link>
        </div>

        <div className="ditto-foot-col">
          <h4>Begin</h4>
          <Link href={isHome ? "#top" : "/"}>First light</Link>
          <Link href="/from-my-city">From my city</Link>
          <Link href="/login">Sign in</Link>
        </div>
      </div>

      <div className="ditto-foot-bottom">
        <span>GoIndia</span>
        <span>Dawn ghats · Dusk ridges · Slow rivers</span>
      </div>
    </footer>);
}
