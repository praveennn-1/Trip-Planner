import { Link } from "@/i18n/navigation";
import { GoIndiaMark, GoIndiaWordmark } from "@/components/brand/GoIndiaLogo";

export function Footer() {
  const linkClass =
    "underline decoration-rule underline-offset-4 hover:text-link hover:decoration-link focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-muted";

  return (
    <footer className="mt-16 border-t-2 border-border bg-surface-muted pb-24 pt-10 text-sm text-muted-foreground md:pb-10">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 md:grid-cols-2">
        <div>
          <Link
            href="/"
            aria-label="GoIndia — Plan India Smarter"
            className="group inline-flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface-muted"
          >
            <GoIndiaMark className="h-11 w-11 shrink-0" />
            <GoIndiaWordmark showTagline className="text-2xl" />
          </Link>
          <p className="mt-3 max-w-md leading-relaxed">
            Plan India Smarter. Travel guides, interactive maps, and INR trip budgets across
            India&apos;s 28 states and 8 union territories.
          </p>
        </div>
        <div>
          <p className="text-base font-bold text-foreground">Explore India</p>
          <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2.5">
            <Link href="/states" className={linkClass}>States and UTs</Link>
            <Link href="/trips" className={linkClass}>Curated trips</Link>
            <Link href="/from-my-city" className={linkClass}>Trips from my city</Link>
            <Link href="/festivals" className={linkClass}>Festivals</Link>
            <Link href="/planner" className={linkClass}>Trip planner</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
