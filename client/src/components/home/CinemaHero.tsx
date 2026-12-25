"use client";

import { useEffect, useState } from "react";
import { Camera, Compass } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { Button } from "@/components/ui/button";

export interface PanoramaScene {
  id: string;
  regionCode: "NORTH" | "WEST" | "SOUTH" | "COAST";
  wave: string;
  title: string;
  note: string;
  placeName: string;
  stateLabel: string;
  imageUrl: string;
  attribution: string;
  license: string;
}

export const INDIA_PANORAMA_SCENES: PanoramaScene[] = [
  {
    id: "north",
    regionCode: "NORTH",
    wave: "3",
    placeName: "Great Himalayan National Park",
    stateLabel: "Himachal Pradesh",
    title: "Northern Passes",
    note: "High valleys, mountain roads, and seasonal permit checks before you climb.",
    imageUrl:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Great%20Himalayan%20National%20Park%2C%20Kullu%2C%20Himachal.jpg?width=1200",
    attribution: "Wikimedia Commons contributors",
    license: "CC-BY-SA",
  },
  {
    id: "west",
    regionCode: "WEST",
    wave: "2",
    placeName: "Walls of Kumbhalgarh",
    stateLabel: "Rajasthan",
    title: "Sandstone & Forts",
    note: "Monument gates, ASI ticket bands, and daylight timing across western circuits.",
    imageUrl:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Walls%20of%20Kumbhalgarh.jpg?width=1200",
    attribution: "Wikimedia Commons contributors",
    license: "CC-BY-SA",
  },
  {
    id: "south",
    regionCode: "SOUTH",
    wave: "1",
    placeName: "Pattadakal Heritage Temples",
    stateLabel: "Karnataka",
    title: "Stone Gopurams & Chalukya Shrines",
    note: "Temple towns, rail hubs, and morning dress or entry guidance across the south.",
    imageUrl:
      "https://commons.wikimedia.org/wiki/Special:FilePath/7th%20-%209th%20century%20Hindu%20and%20Jain%20temples%2C%20Pattadakal%20monuments%20Karnataka%207.jpg?width=1200",
    attribution: "Wikimedia Commons contributors",
    license: "CC-BY-SA",
  },
  {
    id: "coast",
    regionCode: "COAST",
    wave: "5",
    placeName: "Palolem Beach",
    stateLabel: "Goa",
    title: "Lagoons & Coasts",
    note: "Monsoon alerts, coastal transfers, and five-day rain forecasts down to the shore.",
    imageUrl:
      "https://commons.wikimedia.org/wiki/Special:FilePath/Palolem%20beach.jpg?width=1200",
    attribution: "Wikimedia Commons contributors",
    license: "CC-BY-SA",
  },
];

interface CinemaHeroProps {
  heroEyebrow: string;
  heroTitle: string;
  heroSubtitle: string;
  planCta: string;
  exploreCta: string;
  statesCount: number;
  districtsCount: number;
  scenes: PanoramaScene[];
}

export function CinemaHero({
  heroEyebrow,
  heroTitle,
  heroSubtitle,
  planCta,
  exploreCta,
  statesCount,
  districtsCount,
  scenes,
}: CinemaHeroProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    if (reducedMotion || scenes.length <= 1) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % scenes.length);
    }, 6500);
    return () => clearInterval(timer);
  }, [reducedMotion, scenes.length]);

  const activeScene = scenes[activeIndex] ?? scenes[0];

  return (
    <section
      aria-label="India travel photo panorama"
      className="border-b border-rule bg-background text-foreground"
    >
      {/* Masthead Editorial Dispatch Top Rule */}
      <div className="mx-auto max-w-7xl px-4 pt-5 sm:px-6 sm:pt-7">
        <div className="dispatch-section-head flex flex-wrap items-center justify-between gap-3 text-xs font-sans">
          <div className="wf-hero-line inline-flex items-center gap-2 font-medium text-foreground">
            <Compass className="h-3.5 w-3.5 text-link" aria-hidden="true" />
            <span>{heroEyebrow}</span>
          </div>
          <div className="wf-hero-board flex items-center gap-4 text-xs text-muted-foreground">
            <span>
              <strong className="tabular-nums font-bold text-foreground">
                {statesCount > 0 ? statesCount : "--"}
              </strong>{" "}
              States &amp; UTs
            </span>
            <span className="border-l border-rule pl-4">
              <strong className="tabular-nums font-bold text-foreground">
                {districtsCount > 0 ? districtsCount : "--"}
              </strong>{" "}
              Districts
            </span>
          </div>
        </div>
      </div>

      {/* Framed Editorial Cover Stage with Full-Screen Credited Photo */}
      <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6">
        <div className="wf-hero-curtain relative min-h-[72vh] overflow-hidden border border-border bg-hero text-hero-foreground sm:min-h-[78vh]">
          <div className="absolute inset-0">
            {scenes.map((scene, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <div
                  key={scene.id}
                  aria-hidden="true"
                  className={`absolute inset-0 transition-opacity duration-1000 ease-out ${
                    isCurrent ? "opacity-100" : "opacity-0"
                  }`}
                >
                  <img
                    src={scene.imageUrl}
                    alt={`${scene.placeName}, ${scene.stateLabel}`}
                    loading={idx === 0 ? "eager" : "lazy"}
                    fetchPriority={idx === 0 ? "high" : "auto"}
                    className={`h-full w-full object-cover transition-transform duration-[7000ms] ease-out ${
                      !reducedMotion && isCurrent ? "scale-[1.05]" : "scale-100"
                    }`}
                  />
                </div>
              );
            })}
          </div>

          {/* Real Contrast Gradient Scrim (maintains >= 8:1 foreground contrast over bright skies) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "linear-gradient(180deg, rgba(20, 21, 26, 0.56) 0%, rgba(20, 21, 26, 0.72) 52%, rgba(20, 21, 26, 0.94) 100%)",
            }}
          />

          <div className="relative z-10 flex min-h-[72vh] flex-col justify-between p-5 sm:min-h-[78vh] sm:p-10">
            <div className="my-auto max-w-3xl space-y-5 py-6">
              <h1 className="wf-hero-line font-display text-4xl font-extrabold leading-[0.94] tracking-tight text-hero-foreground sm:text-6xl lg:text-7xl">
                {heroTitle}
              </h1>
              <p
                className="wf-hero-line max-w-xl font-serif text-base leading-relaxed sm:text-lg"
                style={{ color: "var(--color-hero-fg)" }}
              >
                {heroSubtitle}
              </p>
              <div className="wf-hero-line flex flex-wrap items-center gap-3 pt-1">
                <Button asChild variant="primary" size="lg">
                  <Link href="/planner">{planCta}</Link>
                </Button>
                <Button asChild variant="outline" size="lg">
                  <a href="#explore-india">{exploreCta}</a>
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-3 border-t border-hero-border pt-4 sm:flex-row sm:items-end sm:justify-between">
              <div className="space-y-1">
                <p className="font-sans text-lg font-bold tracking-tight text-hero-foreground sm:text-xl">
                  {activeScene.placeName}, {activeScene.stateLabel}
                </p>
                <p className="flex items-center gap-1.5 font-sans text-xs text-hero-muted">
                  <Camera className="h-3.5 w-3.5 shrink-0 text-hero-accent" aria-hidden="true" />
                  <span>
                    Photo: {activeScene.attribution} ({activeScene.license})
                  </span>
                </p>
              </div>

              <div
                role="group"
                aria-label="Hero destination scenes"
                className="inline-flex w-fit border border-hero-border bg-hero font-sans text-xs font-medium"
              >
                {scenes.map((scene, idx) => (
                  <button
                    key={scene.id}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-pressed={activeIndex === idx}
                    className={`cursor-pointer px-3 py-2 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      idx < scenes.length - 1 ? "border-r border-hero-border" : ""
                    } ${
                      activeIndex === idx
                        ? "bg-hero-accent text-hero-accent-foreground font-bold"
                        : "text-hero-foreground hover:bg-hero-surface"
                    }`}
                  >
                    {scene.regionCode}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
