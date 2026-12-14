"use client";

import { useLocale, useTranslations } from "next-intl";
import { Compass, Globe, Moon, Sun, Scale, ShieldCheck, User } from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { useAppStore } from "@/store/useAppStore";

export function Navbar() {
  const t = useTranslations();
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { user, compareSlugs, darkMode, toggleDarkMode } = useAppStore();

  const switchLocale = (nextLocale: "en" | "ta" | "hi") => {
    router.replace(pathname, { locale: nextLocale });
  };

  const navClass = (href: string) =>
    `rounded-full px-3 py-1.5 text-sm font-medium transition-colors ${
      pathname === href
        ? "bg-white/15 text-white"
        : "text-slate-200 hover:bg-white/10 hover:text-white"
    }`;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-white/10 bg-[#0B1437]/95 text-white backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-extrabold text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-sky-400 to-[#1E327C] shadow sm:h-9 sm:w-9">
            <Compass className="h-4 w-4 text-white sm:h-5 sm:w-5" />
          </span>
          <span className="text-base tracking-tight sm:text-lg">{t("brand.name")}</span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-1 md:flex">
          <Link href="/states" className={navClass("/states")}>
            {t("nav.explore")}
          </Link>
          <Link href="/trips" className={navClass("/trips")}>
            {t("nav.trips")}
          </Link>
          <Link href="/from-my-city" className={navClass("/from-my-city")}>
            {t("nav.fromMyCity")}
          </Link>
          <Link href="/festivals" className={navClass("/festivals")}>
            {t("nav.festivals")}
          </Link>
          <Link href="/planner" className={navClass("/planner")}>
            {t("nav.planner")}
          </Link>
          <Link href="/compare" className={`flex items-center gap-1 ${navClass("/compare")}`}>
            <Scale className="h-3.5 w-3.5" />
            {t("nav.compare")}
            {compareSlugs.length > 0 && (
              <span className="rounded-full bg-sky-400 px-1.5 text-[11px] font-bold text-[#0B1437]">
                {compareSlugs.length}
              </span>
            )}
          </Link>
          {(user?.role === "admin" || user?.role === "editor") && (
            <Link href="/admin" className={`flex items-center gap-1 text-sky-300 ${navClass("/admin")}`}>
              <ShieldCheck className="h-3.5 w-3.5" />
              {t("nav.admin")}
            </Link>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="flex items-center rounded-full border border-white/15 bg-white/10 p-0.5 text-[11px] sm:text-xs">
            <Globe className="ml-2 mr-1 hidden h-3.5 w-3.5 text-sky-300 sm:block" aria-hidden="true" />
            {(["en", "ta", "hi"] as const).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => switchLocale(loc)}
                aria-label={`Switch language to ${loc}`}
                className={`rounded-full px-1.5 py-1 font-semibold uppercase transition sm:px-2 ${
                  locale === loc
                    ? "bg-white text-[#0B1437] shadow-sm"
                    : "text-slate-200 hover:text-white"
                }`}
              >
                {loc}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={toggleDarkMode}
            aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
            className="flex h-8 w-8 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:bg-white/20"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            href={user ? "/account" : "/login"}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-white px-2.5 text-xs font-bold text-[#0B1437] shadow-sm hover:bg-sky-50 sm:px-3.5"
          >
            <User className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {user ? user.name.split(" ")[0] : t("nav.login")}
            </span>
          </Link>
        </div>
      </div>
    </header>
  );
}
