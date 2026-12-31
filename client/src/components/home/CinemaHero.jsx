"use client";
import { useEffect, useRef, useState } from "react";
import { Link } from "@/i18n/navigation";

const HERO_SLIDES = [
    {
        src: "/images/ditto/hero-himalayas.jpg",
        alt: "Blue Himalayan mountain ridges at dusk beneath a warm copper-lit sky",
        place: "The Himalayas",
        note: "Dusk, last light",
    },
    {
        src: "/images/ditto/dest-ladakh.jpg",
        alt: "Turquoise Pangong Lake beneath bare ochre mountains in Ladakh",
        place: "Ladakh",
        note: "Pangong Lake, clear blue",
    },
    {
        src: "/images/ditto/hero-tajmahal.jpg",
        alt: "The Taj Mahal reflected along its marble gardens in Agra",
        place: "Taj Mahal, Agra",
        note: "Dawn, soft marble light",
    },
    {
        src: "/images/ditto/hero-kerala.jpg",
        alt: "Misty green tea plantations across the hills of Munnar, Kerala",
        place: "Kerala",
        note: "Munnar tea hills",
    },
    {
        src: "/images/ditto/dest-jaipur.jpg",
        alt: "The pink sandstone facade of Hawa Mahal in Jaipur in warm late-afternoon light",
        place: "Rajasthan",
        note: "Hawa Mahal, Jaipur",
    },
    {
        src: "/images/ditto/hero-gujarat.jpg",
        alt: "The vast white salt desert of the Rann of Kutch in Gujarat",
        place: "Gujarat",
        note: "Rann of Kutch, white desert",
    },
    {
        src: "/images/ditto/dest-varanasi.jpg",
        alt: "Wooden boats on the Ganges at sunrise along the Varanasi ghats",
        place: "Varanasi",
        note: "Sunrise on the ghats",
    },
    {
        src: "/images/ditto/dest-goa.jpg",
        alt: "Palm trees silhouetted over a Goan beach at sunset along the Arabian Sea",
        place: "Goa",
        note: "Arabian Sea coastline",
    },
    {
        src: "/images/ditto/journey-3.jpg",
        alt: "A living root bridge woven over a clear forest stream in Meghalaya",
        place: "Meghalaya",
        note: "Living root bridges",
    },
    {
        src: "/images/ditto/journey-2.jpg",
        alt: "The carved stone chariot at Vittala Temple in Hampi, Karnataka",
        place: "Hampi",
        note: "Vittala Temple ruins",
    },
];

function splitAnimatedChars(text, startDelay) {
    let delay = startDelay;
    const nodes = Array.from(text).map((char, idx) => {
        const chDelay = delay.toFixed(2);
        delay += 0.03;
        return (<span key={`${idx}-${char}`} className="ch" style={{ animationDelay: `${chDelay}s` }}>
        {char === " " ? "\u00A0" : char}
      </span>);
    });
    return { nodes, nextDelay: delay + 0.12 };
}

export function CinemaHero(_props) {
    const mediaRef = useRef(null);
    const copyRef = useRef(null);
    const [activeSlide, setActiveSlide] = useState(0);

    useEffect(() => {
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduced)
            return;
        const timer = window.setInterval(() => {
            setActiveSlide((prev) => (prev + 1) % HERO_SLIDES.length);
        }, 2500);
        return () => window.clearInterval(timer);
    }, []);

    useEffect(() => {
        const media = mediaRef.current;
        const copy = copyRef.current;
        if (!media || !copy)
            return;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        if (reduced)
            return;
        let target = window.scrollY;
        let current = target;
        let rafId = 0;
        const onScroll = () => {
            target = window.scrollY;
        };
        window.addEventListener("scroll", onScroll, { passive: true });
        const loop = () => {
            current += (target - current) * 0.085;
            const vh = window.innerHeight || 1;
            const p = Math.min(current / vh, 1);
            media.style.transform = `translateY(${current * 0.32}px) scale(${1 + p * 0.06})`;
            copy.style.transform = `translateY(${current * -0.14}px)`;
            copy.style.opacity = String(Math.max(0, 1 - p * 0.9));
            rafId = window.requestAnimationFrame(loop);
        };
        rafId = window.requestAnimationFrame(loop);
        return () => {
            window.removeEventListener("scroll", onScroll);
            window.cancelAnimationFrame(rafId);
        };
    }, []);

    const line1 = splitAnimatedChars("India, at", 0.3);
    const line2 = splitAnimatedChars("first light.", line1.nextDelay);
    const slide = HERO_SLIDES[activeSlide];

    return (<header className="ditto-hero" id="top">
      <div className="ditto-hero-media" id="heroMedia" ref={mediaRef}>
        {HERO_SLIDES.map((s, idx) => (
          <img
            key={s.src}
            src={s.src}
            alt={s.alt}
            fetchPriority={idx === 0 ? "high" : "auto"}
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover",
              opacity: idx === activeSlide ? 1 : 0,
              transform: idx === activeSlide ? "scale(1.06)" : "scale(1)",
              transition: "opacity 0.5s ease, transform 6.5s ease-out",
            }}
          />
        ))}
      </div>
      <div className="ditto-hero-shade"/>
      <div className="ditto-hero-grain"/>

      <div className="ditto-hero-copy" id="heroCopy" ref={copyRef}>
        <p className="ditto-tagline">Plan India smarter</p>
        <h1 id="headline" aria-label="India, at first light.">
          <span className="line" aria-hidden="true">
            {line1.nodes}
          </span>
          <span className="line it" aria-hidden="true">
            {line2.nodes}
          </span>
        </h1>
        <p className="ditto-lede">
          GOIndia shapes each journey around the hour, the season and the road — so you arrive
          at a place in the moment it is most itself.
        </p>
        <div className="ditto-hero-actions">
          <Link className="ditto-btn" href="/planner">
            Plan my journey{" "}
            <span className="arr" aria-hidden="true">
              →
            </span>
          </Link>
          <span className="ditto-hero-note">Dawn ghats · Dusk ridges · Slow rivers</span>
        </div>
      </div>

      <p className="ditto-hero-meta">
        {slide.place}
        <br />
        {slide.note}
      </p>
    </header>);
}
