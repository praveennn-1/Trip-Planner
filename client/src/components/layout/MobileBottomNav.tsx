"use client";

import { Compass, Home, Map, Route, User } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";

export function MobileBottomNav() {
  const pathname = usePathname();
  const items = [
    { href: "/", label: "Home", icon: Home },
    { href: "/states", label: "States", icon: Map },
    { href: "/planner", label: "Plan", icon: Route },
    { href: "/trips", label: "Trips", icon: Compass },
    { href: "/account", label: "Account", icon: User },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 border-t-2 border-border bg-surface lg:hidden"
    >
      {items.map((item, idx) => {
        const Icon = item.icon;
        const active = pathname === item.href;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-bold transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
              idx < items.length - 1 ? "border-r border-rule" : ""
            } ${
              active
                ? "bg-primary text-primary-foreground"
                : "text-foreground hover:bg-surface-muted"
            }`}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
