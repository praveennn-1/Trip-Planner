"use client";
import { useEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
let pluginRegistered = false;
function ensureScrollTrigger() {
    if (!pluginRegistered && typeof window !== "undefined") {
        gsap.registerPlugin(ScrollTrigger);
        pluginRegistered = true;
    }
}
/**
 * Editorial Dispatch motion signature:
 * 1) Cover-headline stagger + framed hero/map curtain reveal
 * 2) Clean staggered ScrollTrigger.batch() reveals for region & destination cards
 * Respects prefers-reduced-motion and avoids mobile layout shifts.
 */
export function useWayfindHomeMotion(scopeRef) {
    useEffect(() => {
        const root = scopeRef.current;
        if (!root || typeof window === "undefined")
            return;
        ensureScrollTrigger();
        const mm = gsap.matchMedia();
        mm.add({
            isDesktop: "(min-width: 768px)",
            isMobile: "(max-width: 767px)",
            reduceMotion: "(prefers-reduced-motion: reduce)",
        }, (context) => {
            const conditions = context.conditions;
            if (conditions.reduceMotion) {
                gsap.set(".wf-hero-line, .wf-hero-curtain, .wf-hero-board, .wf-curtain, .wf-scroll-card", { clearProps: "all" });
                return;
            }
            const heroLines = gsap.utils.toArray(".wf-hero-line", root);
            const heroCurtains = gsap.utils.toArray(".wf-hero-curtain", root);
            const heroBoards = gsap.utils.toArray(".wf-hero-board", root);
            if (heroLines.length > 0 || heroCurtains.length > 0 || heroBoards.length > 0) {
                const heroTl = gsap.timeline({ defaults: { ease: "power3.out" } });
                if (heroCurtains.length > 0) {
                    heroTl.from(heroCurtains, {
                        clipPath: "inset(0 0 12% 0)",
                        scale: conditions.isDesktop ? 1.015 : 1.008,
                        duration: 0.45,
                        clearProps: "clipPath,transform",
                    });
                }
                if (heroLines.length > 0) {
                    heroTl.from(heroLines, {
                        y: conditions.isDesktop ? 14 : 8,
                        autoAlpha: 0,
                        duration: 0.35,
                        stagger: 0.05,
                        clearProps: "transform,opacity,visibility",
                    }, heroCurtains.length > 0 ? "-=0.35" : 0);
                }
                if (heroBoards.length > 0) {
                    heroTl.from(heroBoards, {
                        y: conditions.isDesktop ? 10 : 5,
                        autoAlpha: 0,
                        duration: 0.3,
                        clearProps: "transform,opacity,visibility",
                    }, "-=0.25");
                }
            }
            const sectionCurtains = gsap.utils.toArray(".wf-curtain", root);
            sectionCurtains.forEach((el) => {
                gsap.from(el, {
                    clipPath: "inset(0 0 14% 0)",
                    duration: 0.65,
                    ease: "power3.out",
                    clearProps: "clipPath",
                    scrollTrigger: {
                        trigger: el,
                        start: "top 88%",
                        once: true,
                    },
                });
            });
            const scrollCards = gsap.utils.toArray(".wf-scroll-card", root);
            if (scrollCards.length > 0) {
                ScrollTrigger.batch(scrollCards, {
                    start: "top 90%",
                    once: true,
                    onEnter: (batch) => {
                        gsap.from(batch, {
                            y: conditions.isDesktop ? 14 : 6,
                            autoAlpha: 0,
                            duration: 0.42,
                            stagger: 0.05,
                            ease: "power3.out",
                            overwrite: true,
                            clearProps: "transform,opacity,visibility",
                        });
                    },
                });
            }
        }, root);
        return () => {
            mm.revert();
        };
    }, [scopeRef]);
}
