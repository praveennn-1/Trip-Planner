"use client";

import { Compass, Home, Map, Sparkles, User } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";

export function MobileBottomNav() {
  const pathname = usePathname();
  const items = [
    { href: "/", label: "Home", icon: Home },
    { href: "/states", label: "India", icon: Map },
    { href: "/planner", label: "Plan", icon: Sparkles },
    { href: "/trips", label: "Trips", icon: Compass },
    { href: "/account", label: "Profile", icon: User },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print fixed bottom-3 left-1/2 z-40 flex w-[94vw] max-w-md -translate-x-1/2 items-center justify-around rounded-full border border-border-subtle bg-surface/90 p-1 shadow-xl backdrop-blur-xl md:hidden"
    >
      {items.map((item) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            className={`flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-2 text-[11px] font-semibold transition-all sm:px-3 ${
              active
                ? "navy-cta-gradient text-white shadow"
                : "text-text-secondary hover:text-text-primary"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
