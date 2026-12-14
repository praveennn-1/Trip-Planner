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
        ? "bg-[#ADC7E9]/20 text-[#ADC7E9]"
        : "text-[#D8E6F7] hover:bg-[#ADC7E9]/10 hover:text-[#ADC7E9]"
    }`;

  return (
    <header className="no-print sticky top-0 z-40 border-b border-[#ADC7E9]/15 bg-[#080F21]/95 text-[#D8E6F7] backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2 font-extrabold text-[#D8E6F7]">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#ADC7E9] to-[#162447] shadow sm:h-9 sm:w-9">
            <Compass className="h-4 w-4 text-[#080F21] sm:h-5 sm:w-5" />
          </span>
          <span className="text-base tracking-tight text-[#ADC7E9] sm:text-lg">{t("brand.name")}</span>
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
              <span className="rounded-full bg-[#ADC7E9] px-1.5 text-[11px] font-bold text-[#080F21]">
                {compareSlugs.length}
              </span>
            )}
          </Link>
          {(user?.role === "admin" || user?.role === "editor") && (
            <Link href="/admin" className={`flex items-center gap-1 text-[#ADC7E9] ${navClass("/admin")}`}>
              <ShieldCheck className="h-3.5 w-3.5" />
              {t("nav.admin")}
            </Link>
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          <div className="flex items-center rounded-full border border-[#ADC7E9]/25 bg-[#ADC7E9]/10 p-0.5 text-[11px] sm:text-xs">
            <Globe className="ml-2 mr-1 hidden h-3.5 w-3.5 text-[#ADC7E9] sm:block" aria-hidden="true" />
            {(["en", "ta", "hi"] as const).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => switchLocale(loc)}
                aria-label={`Switch language to ${loc}`}
                className={`rounded-full px-1.5 py-1 font-semibold uppercase transition sm:px-2 ${
                  locale === loc
                    ? "bg-[#ADC7E9] text-[#080F21] shadow-sm"
                    : "text-slate-200 hover:text-[#ADC7E9]"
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
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[#ADC7E9]/25 bg-[#ADC7E9]/10 text-[#ADC7E9] hover:bg-[#ADC7E9]/20"
          >
            {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <Link
            href={user ? "/account" : "/login"}
            className="inline-flex h-8 items-center gap-1.5 rounded-full bg-[#ADC7E9] px-2.5 text-xs font-bold text-[#080F21] shadow-sm hover:bg-[#c3d7f0] sm:px-3.5"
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
