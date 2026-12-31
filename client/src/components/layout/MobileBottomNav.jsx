"use client";
import { Compass, Home, LocateFixed, Map, Route } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
export function MobileBottomNav() {
    const pathname = usePathname();
    if (pathname === "/" || pathname === "")
        return null;
    const items = [
        { href: "/", label: "Home", icon: Home },
        { href: "/states", label: "Explore", icon: Map },
        { href: "/from-my-city", label: "From City", icon: LocateFixed },
        { href: "/planner", label: "Planner", icon: Route },
        { href: "/trips", label: "Journeys", icon: Compass },
    ];
    return (<nav aria-label="Mobile navigation" className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t border-rule bg-background lg:hidden">
      {items.map((item, idx) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (<Link key={item.href} href={item.href} aria-current={active ? "page" : undefined} className={`flex min-h-[52px] flex-col items-center justify-center gap-0.5 py-2 font-sans text-[11px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${idx < items.length - 1 ? "border-r border-rule" : ""} ${active
                    ? "bg-primary text-primary-foreground"
                    : "text-foreground hover:bg-surface-muted"}`}>
            <Icon className="h-4 w-4" aria-hidden="true"/>
            <span>{item.label}</span>
          </Link>);
        })}
    </nav>);
}
