"use client";

import { useTranslations } from "next-intl";
import { Moon, Sun, Scale, ShieldCheck, User } from "lucide-react";
import { Link, usePathname } from "@/i18n/navigation";
import { useAppStore } from "@/store/useAppStore";
import { GoIndiaMark, GoIndiaWordmark } from "@/components/brand/GoIndiaLogo";

export function Navbar() {
  const t = useTranslations();
  const pathname = usePathname();
  const { user, compareSlugs, darkMode, toggleDarkMode } = useAppStore();

  const focusRing =
    "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface";

  const navClass = (href: string) =>
    `whitespace-nowrap px-2.5 py-1.5 text-sm font-bold transition-colors duration-150 xl:px-3 ${focusRing} ${
      pathname === href
        ? "bg-accent text-accent-foreground"
        : "text-foreground hover:bg-surface-muted"
    }`;

  return (
    <header className="no-print sticky top-0 z-40 border-b-2 border-border bg-surface text-foreground">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4">
        <Link
          href="/"
          aria-label={`${t("brand.name")} — Plan India Smarter`}
          className={`group flex shrink-0 items-center gap-2.5 px-1 py-1 font-extrabold text-foreground ${focusRing}`}
        >
          <GoIndiaMark className="h-10 w-10 shrink-0" />
          <GoIndiaWordmark className="text-xl sm:text-2xl" />
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 lg:flex">
          <Link
            href="/states"
            aria-current={pathname === "/states" ? "page" : undefined}
            className={navClass("/states")}
          >
            {t("nav.explore")}
          </Link>
          <Link
            href="/trips"
            aria-current={pathname === "/trips" ? "page" : undefined}
            className={navClass("/trips")}
          >
            {t("nav.trips")}
          </Link>
          <Link
            href="/from-my-city"
            aria-current={pathname === "/from-my-city" ? "page" : undefined}
            className={navClass("/from-my-city")}
          >
            {t("nav.fromMyCity")}
          </Link>
          <Link
            href="/festivals"
            aria-current={pathname === "/festivals" ? "page" : undefined}
            className={navClass("/festivals")}
          >
            {t("nav.festivals")}
          </Link>
          <Link
            href="/planner"
            aria-current={pathname === "/planner" ? "page" : undefined}
            className={navClass("/planner")}
          >
            {t("nav.planner")}
          </Link>
          <Link
            href="/compare"
            aria-current={pathname === "/compare" ? "page" : undefined}
            className={`flex items-center gap-1.5 ${navClass("/compare")}`}
          >
            <Scale className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t("nav.compare")}</span>
            {compareSlugs.length > 0 && (
              <span
                role="status"
                aria-atomic="true"
                aria-label={`${compareSlugs.length} places in compare`}
                className="bg-primary px-1.5 py-0.5 text-[11px] font-extrabold text-primary-foreground"
              >
                {compareSlugs.length}
              </span>
            )}
          </Link>
          {(user?.role === "admin" || user?.role === "editor") && (
            <Link
              href="/admin"
              aria-current={pathname === "/admin" ? "page" : undefined}
              className={`flex items-center gap-1 ${navClass("/admin")}`}
            >
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t("nav.admin")}</span>
            </Link>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            aria-pressed={darkMode}
            className={`flex h-8 w-8 cursor-pointer items-center justify-center border-2 border-border bg-surface text-foreground transition-colors duration-150 hover:bg-surface-muted ${focusRing}`}
          >
            {darkMode ? (
              <Sun className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4" aria-hidden="true" />
            )}
          </button>

          <Link
            href={user ? "/account" : "/login"}
            className={`inline-flex h-8 items-center gap-1.5 border-2 border-primary bg-primary px-2.5 text-xs font-extrabold text-primary-foreground transition-colors duration-150 hover:border-primary-hover hover:bg-primary-hover sm:px-3.5 ${focusRing}`}
          >
            <User className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">
              {user ? user.name.split(" ")[0] : t("nav.login")}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
