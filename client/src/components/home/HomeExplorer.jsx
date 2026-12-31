"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { STATES_AND_UTS, findStateOrUt, normalizeStateCode } from "@bharatyatra/shared";
import { Link } from "@/i18n/navigation";
import { apiFetch } from "@/lib/api";
import { formatPlaceName, formatPlaceType, formatSlugTitle } from "@/lib/format";
import { CinemaHero } from "@/components/home/CinemaHero";
import { IndiaMapLibre } from "@/components/map/IndiaMapLibre";
import { PlaceCardImage } from "@/components/places/PlaceCardImage";
import { StateSelectDropdown } from "@/components/ui/StateSelectDropdown";
import { SearchAutocomplete } from "@/components/home/SearchAutocomplete";
import { ErrorBoundary } from "@/components/ErrorBoundary";
const DESTINATION_CARDS = [
    {
        key: "himalayas",
        no: "01",
        title: "The Himalayas",
        where: "Uttarakhand · Himachal",
        stateCode: "HP",
        queryHint: "",
        description: "Valleys that hold their breath at dusk. Walk in slowly, sleep in stone villages, wake above the clouds.",
        best: "Best light — last hour before dark",
        image: "/images/ditto/dest-himalayas.jpg",
        alt: "Himalayan ridges in copper dusk light above dark valleys",
        cardClass: "ditto-card wide",
    },
    {
        key: "varanasi",
        no: "02",
        title: "Varanasi",
        where: "Uttar Pradesh",
        stateCode: "UP",
        queryHint: "Varanasi",
        description: "Be on the water before the sun clears the far bank, when the ghats are bells, mist and first tea.",
        best: "Best light — sunrise on the river",
        image: "/images/ditto/dest-varanasi.jpg",
        alt: "Wooden boats on the Ganges at sunrise, temple ghats along the Varanasi riverfront",
        cardClass: "ditto-card tall",
    },
    {
        key: "jaipur",
        no: "03",
        title: "Jaipur",
        where: "Rajasthan",
        stateCode: "RJ",
        queryHint: "Jaipur",
        description: "Nine hundred and fifty-three windows, one golden hour. See the pink city while its stone still glows.",
        best: "Best light — golden hour",
        image: "/images/ditto/dest-jaipur.jpg",
        alt: "The pink sandstone facade of Hawa Mahal in Jaipur in warm late-afternoon light",
        cardClass: "ditto-card",
    },
    {
        key: "kerala",
        no: "04",
        title: "Kerala",
        where: "Backwaters",
        stateCode: "KL",
        queryHint: "",
        description: "A houseboat, a slow canal, nowhere to be. One anchorage per evening along palm-lined canals.",
        best: "Best light — late afternoon drift",
        image: "/images/ditto/dest-kerala.jpg",
        alt: "A traditional houseboat drifting past palm trees on the Kerala backwaters",
        cardClass: "ditto-card",
    },
    {
        key: "goa",
        no: "05",
        title: "Goa",
        where: "Arabian Sea coast",
        stateCode: "GA",
        queryHint: "",
        description: "South for open sand, north for long evenings — and old Portuguese lanes in between.",
        best: "Best light — sunset, feet in sand",
        image: "/images/ditto/dest-goa.jpg",
        alt: "Palm trees silhouetted over a Goan beach as the sun sets into the Arabian Sea",
        cardClass: "ditto-card",
    },
    {
        key: "ladakh",
        no: "06",
        title: "Ladakh",
        where: "Pangong · Nubra · Leh",
        stateCode: "LA",
        queryHint: "",
        description: "A high desert where the lake changes colour by the hour and monasteries keep mountain silence.",
        best: "Best light — clear midday blue",
        image: "/images/ditto/dest-ladakh.jpg",
        alt: "Turquoise Pangong Lake beneath bare ochre mountains in Ladakh",
        cardClass: "ditto-card full",
    },
    {
        key: "agra",
        no: "07",
        title: "Agra & Taj Mahal",
        where: "Uttar Pradesh",
        stateCode: "UP",
        queryHint: "Taj Mahal",
        description: "White marble reflected along quiet garden pools before the daytime heat and crowds arrive.",
        best: "Best light — first dawn glow",
        image: "/images/ditto/hero-tajmahal.jpg",
        alt: "The Taj Mahal reflected in its marble garden pool in Agra at dawn",
        cardClass: "ditto-card wide",
    },
    {
        key: "kutch",
        no: "08",
        title: "Rann of Kutch",
        where: "Gujarat",
        stateCode: "GJ",
        queryHint: "Kutch",
        description: "A blinding salt horizon that turns silver under the full moon, framed by desert craft villages.",
        best: "Best light — sunset & full moon",
        image: "/images/ditto/hero-gujarat.jpg",
        alt: "The vast white salt desert of the Great Rann of Kutch in Gujarat",
        cardClass: "ditto-card tall",
    },
    {
        key: "hampi",
        no: "09",
        title: "Hampi",
        where: "Karnataka",
        stateCode: "KA",
        queryHint: "Hampi",
        description: "A fallen empire scattered across copper boulders, riverside ruins, and quiet coracle crossings.",
        best: "Best light — late afternoon from Matanga Hill",
        image: "/images/ditto/journey-2.jpg",
        alt: "The carved stone chariot at Vittala Temple in Hampi, Karnataka",
        cardClass: "ditto-card",
    },
    {
        key: "meghalaya",
        no: "10",
        title: "Meghalaya",
        where: "Shillong · Cherrapunji",
        stateCode: "ML",
        queryHint: "",
        description: "Rainforest ridges, plunge waterfalls, and living root bridges woven over clear mountain streams.",
        best: "Best light — post-rain morning mist",
        image: "/images/ditto/journey-3.jpg",
        alt: "A living root bridge woven across a forest stream in Meghalaya",
        cardClass: "ditto-card",
    },
    {
        key: "udaipur",
        no: "11",
        title: "Udaipur",
        where: "Lake Pichola · Rajasthan",
        stateCode: "RJ",
        queryHint: "Udaipur",
        description: "White marble ghats, rooftop courtyards, and still water doubling every palace lantern at dusk.",
        best: "Best light — blue hour across the lake",
        image: "/images/ditto/journey-1.jpg",
        alt: "Lake Palace illuminated at dusk across Lake Pichola in Udaipur",
        cardClass: "ditto-card",
    },
    {
        key: "munnar",
        no: "12",
        title: "Munnar Tea Hills",
        where: "Western Ghats · Kerala",
        stateCode: "KL",
        queryHint: "Munnar",
        description: "Steep emerald tea slopes where low cloud drifts between estate roads and quiet spice towns.",
        best: "Best light — crisp early morning haze",
        image: "/images/ditto/hero-kerala.jpg",
        alt: "Misty green tea plantations curving across the hills of Munnar, Kerala",
        cardClass: "ditto-card full",
    },
];
const QUICK_CHIPS = [
    { label: "The Himalayas", sub: "Himachal · Uttarakhand", stateCode: "HP", q: "" },
    { label: "Varanasi", sub: "Uttar Pradesh", stateCode: "UP", q: "Varanasi" },
    { label: "Jaipur", sub: "Rajasthan", stateCode: "RJ", q: "Jaipur" },
    { label: "Kerala Backwaters", sub: "Kerala", stateCode: "KL", q: "" },
    { label: "Goa", sub: "Arabian Sea coast", stateCode: "GA", q: "" },
    { label: "Ladakh", sub: "Leh · Nubra · Pangong", stateCode: "LA", q: "" },
    { label: "Hampi", sub: "Karnataka", stateCode: "KA", q: "Hampi" },
    { label: "Meghalaya", sub: "Shillong · Cherrapunji", stateCode: "ML", q: "" },
];
const JOURNEYS = [
    {
        stateCode: "RJ",
        daysTag: "6 days · Rajasthan",
        route: "Jaipur → Jodhpur → Udaipur",
        titlePrefix: "The palace",
        titleEm: "slow loop",
        description: "Pink stone at golden hour, blue lanes by morning, and a lake that doubles every palace at dusk. One fort a day, never two.",
        image: "/images/ditto/journey-1.jpg",
        alt: "Lake Palace lit at dusk on Lake Pichola, Udaipur",
    },
    {
        stateCode: "KA",
        daysTag: "4 days · Karnataka",
        route: "Hampi → Anegundi → Tungabhadra",
        titlePrefix: "Stones that",
        titleEm: "remember",
        description: "A fallen empire scattered through boulder country. Cross the river by coracle, climb Matanga Hill for the last light.",
        image: "/images/ditto/journey-2.jpg",
        alt: "The carved stone chariot at Vittala Temple in Hampi",
    },
    {
        stateCode: "ML",
        daysTag: "5 days · Meghalaya",
        route: "Shillong → Cherrapunji → Nongriat",
        titlePrefix: "Bridges grown,",
        titleEm: "not built",
        description: "Roots guided over decades into crossings that strengthen with age. Descend 3,500 steps into the green and stay the night.",
        image: "/images/ditto/journey-3.jpg",
        alt: "A living root bridge woven over a clear forest stream in Meghalaya",
    },
    {
        stateCode: "KL",
        daysTag: "7 days · Kerala",
        route: "Kochi → Alleppey → Varkala",
        titlePrefix: "The slow",
        titleEm: "water road",
        description: "Chinese fishing nets at dawn, a houseboat through the backwaters, then cliff-top evenings where the sea does the talking.",
        image: "/images/ditto/journey-4.jpg",
        alt: "Houseboat drifting through palm-lined Kerala backwaters",
    },
    {
        stateCode: "LA",
        daysTag: "8 days · Ladakh",
        route: "Leh → Nubra → Pangong",
        titlePrefix: "High passes,",
        titleEm: "thin air",
        description: "Cross Khardung La at morning frost, follow the Shyok valley into dunes, and watch Pangong shift from slate to cobalt.",
        image: "/images/ditto/dest-ladakh.jpg",
        alt: "Turquoise Pangong Lake framed by ochre mountains in Ladakh",
    },
    {
        stateCode: "UP",
        daysTag: "4 days · Uttar Pradesh",
        route: "Varanasi → Sarnath → Chunar",
        titlePrefix: "Ghats before",
        titleEm: "sunrise",
        description: "Row past eighty-four stone steps at first light, walk quiet stupas in Sarnath, and watch sandstone forts above the river.",
        image: "/images/ditto/dest-varanasi.jpg",
        alt: "Wooden boats on the Ganges along the Varanasi riverfront at dawn",
    },
    {
        stateCode: "HP",
        daysTag: "6 days · Himachal",
        route: "Shimla → Sangla → Chitkul",
        titlePrefix: "Deodar &",
        titleEm: "river valleys",
        description: "Follow the Sutlej past apple orchards and slate-roofed Kinnauri villages until the motor road ends at the last border hamlet.",
        image: "/images/ditto/dest-himalayas.jpg",
        alt: "Himalayan ridges bathed in warm dusk light",
    },
    {
        stateCode: "GA",
        daysTag: "5 days · Goa",
        route: "Fontainhas → Divar → Agonda",
        titlePrefix: "Laterite lanes",
        titleEm: "and tide",
        description: "Ochre verandahs in Panjim by morning, ferry crossings onto quiet river islands, and empty southern coves at dusk.",
        image: "/images/ditto/dest-goa.jpg",
        alt: "Palm silhouettes over a quiet Goa beach at sunset",
    },
];
export function HomeExplorer({ initialStates, initialPlaces, initialTotal = 0, initialStateCode = "", initialQuery = "", totalDistricts, }) {
    const rootRef = useRef(null);
    const bandSecRef = useRef(null);
    const bandMediaRef = useRef(null);
    const jRowRef = useRef(null);
    const [q, setQ] = useState(initialQuery);
    const [stateCode, setStateCode] = useState(initialStateCode);
    const [type, setType] = useState("");
    const [wave, setWave] = useState("");
    const [wheelchairOnly, setWheelchairOnly] = useState(false);
    const [visibleCount, setVisibleCount] = useState(initialStateCode ? 300 : 12);
    const [urlHydrated, setUrlHydrated] = useState(false);

    // Hydrate filters from URL query params once on mount
    useEffect(() => {
        if (typeof window === "undefined") return;
        const sp = new URLSearchParams(window.location.search);
        const paramState = normalizeStateCode(sp.get("state") || sp.get("stateCode") || "");
        const paramQ = sp.get("q") || "";
        const paramType = sp.get("type") || "";
        const paramWave = sp.get("wave") || "";
        const paramStep = sp.get("stepFree") === "true";
        if (paramState) setStateCode(paramState);
        if (paramQ) setQ(paramQ);
        if (paramType) setType(paramType);
        if (paramWave) setWave(paramWave);
        if (paramStep) setWheelchairOnly(true);
        setUrlHydrated(true);
    }, []);

    // Keep URL query params synced with active filters (no stale filters wiping results)
    useEffect(() => {
        if (!urlHydrated || typeof window === "undefined") return;
        const url = new URL(window.location.href);
        if (q.trim()) url.searchParams.set("q", q.trim());
        else url.searchParams.delete("q");
        if (stateCode) url.searchParams.set("state", normalizeStateCode(stateCode) || stateCode);
        else url.searchParams.delete("state");
        if (type) url.searchParams.set("type", type);
        else url.searchParams.delete("type");
        if (wave) url.searchParams.set("wave", wave);
        else url.searchParams.delete("wave");
        if (wheelchairOnly) url.searchParams.set("stepFree", "true");
        else url.searchParams.delete("stepFree");
        url.searchParams.delete("stateCode");
        window.history.replaceState({}, "", `${url.pathname}${url.search}${url.hash}`);
    }, [q, stateCode, type, wave, wheelchairOnly, urlHydrated]);

    const { data: fallbackStatesData } = useQuery({
        queryKey: ["ditto-geo-states"],
        enabled: initialStates.length < 36,
        queryFn: () => apiFetch("/geo/states").catch(() => ({ items: [] })),
    });
    const statesList = useMemo(() => {
        const fromProps = Array.isArray(initialStates) ? initialStates : [];
        const fromApi = Array.isArray(fallbackStatesData?.items) ? fallbackStatesData.items : [];
        if (fromProps.length >= 36) return fromProps;
        if (fromApi.length >= 36) return fromApi;
        return STATES_AND_UTS.map((s) => ({
            code: s.code,
            slug: s.slug,
            name: { en: s.name },
            kind: s.kind,
            curationWave: s.wave,
        }));
    }, [initialStates, fallbackStatesData]);
    const normalizedFilterState = normalizeStateCode(stateCode);
    const selectedStateObj = normalizedFilterState ? findStateOrUt(normalizedFilterState) : null;
    const { data: searchData, isFetching, isError: isSearchError, refetch: refetchSearch } = useQuery({
        queryKey: ["ditto-places-search", q, normalizedFilterState, type, wave, wheelchairOnly],
        placeholderData: (prev) => prev,
        queryFn: async () => {
            const params = new URLSearchParams();
            if (q.trim())
                params.set("q", q.trim());
            if (normalizedFilterState)
                params.set("stateCode", normalizedFilterState);
            if (type)
                params.set("type", type);
            if (wave)
                params.set("wave", wave);
            if (wheelchairOnly)
                params.set("wheelchairAccessible", "true");
            params.set("limit", normalizedFilterState ? "300" : "24");
            return await apiFetch(`/places?${params.toString()}`);
        },
        initialData: q === initialQuery && normalizedFilterState === initialStateCode && !type && !wave && !wheelchairOnly && initialPlaces.length > 0
            ? { engine: "ssr", total: initialTotal || initialPlaces.length, items: initialPlaces }
            : undefined,
    });
    const places = useMemo(() => {
        const raw = searchData?.items ?? [];
        return [...raw].sort((a, b) => Number(Boolean(b.photos?.[0]?.url)) - Number(Boolean(a.photos?.[0]?.url)));
    }, [searchData?.items]);
    const totalMatched = searchData?.total ?? places.length;
    useEffect(() => {
        const root = rootRef.current;
        if (!root)
            return;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const revealEls = root.querySelectorAll(".ditto-card, .ditto-reveal, .ditto-j-card");
        revealEls.forEach((el, i) => {
            if (el.classList.contains("ditto-card") || el.classList.contains("ditto-j-card")) {
                el.style.transitionDelay = `${(i % 3) * 0.13}s`;
            }
        });
        const io = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("in");
                    io.unobserve(entry.target);
                }
            });
        }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
        revealEls.forEach((el) => io.observe(el));
        const fallbackTimer = window.setTimeout(() => {
            revealEls.forEach((el) => el.classList.add("in"));
        }, 3000);
        let rafId = 0;
        const band = bandMediaRef.current;
        const bandSec = bandSecRef.current;
        if (!reduced && band && bandSec) {
            const tick = () => {
                const vh = window.innerHeight || 1;
                const r = bandSec.getBoundingClientRect();
                if (r.bottom > 0 && r.top < vh) {
                    const bp = (r.top + r.height / 2 - vh / 2) / vh;
                    band.style.transform = `translateY(${bp * -46}px)`;
                }
                rafId = window.requestAnimationFrame(tick);
            };
            rafId = window.requestAnimationFrame(tick);
        }
        return () => {
            io.disconnect();
            window.clearTimeout(fallbackTimer);
            window.cancelAnimationFrame(rafId);
        };
    }, []);
    const filterAndScrollToMap = (nextStateCode, nextQ = "") => {
        setStateCode(nextStateCode);
        setQ(nextQ);
        setType("");
        setWave("");
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        document
            .getElementById("search")
            ?.scrollIntoView({ behavior: reduced ? "auto" : "smooth" });
    };
    const scrollJourneys = (dir) => {
        const row = jRowRef.current;
        if (!row)
            return;
        const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const card = row.querySelector(".ditto-j-card");
        const w = card ? card.getBoundingClientRect().width + 36 : 420;
        row.scrollBy({ left: dir * w, behavior: reduced ? "auto" : "smooth" });
    };
    const hasFilters = Boolean(q || stateCode || type || wave || wheelchairOnly);
    return (<div ref={rootRef} className="ditto-root">
      {/* 1. HERO */}
      <CinemaHero />

      {/* 2. DESTINATIONS */}
      <section className="ditto-places" id="destinations">
        <div className="ditto-sec-head ditto-reveal">
          <p className="kicker">Destinations</p>
          <h2>
            Where the light <em>lands first</em>
          </h2>
          <p>
            Twelve beginnings across India, each timed to its best hour. Select any region to
            filter stops on the map below.
          </p>
        </div>

        <div className="ditto-cards">
          {DESTINATION_CARDS.map((card) => (<button key={card.key} type="button" className={card.cardClass} data-dest={card.key} onClick={() => filterAndScrollToMap(card.stateCode, card.queryHint)}>
              <figure>
                <img src={card.image} alt={card.alt} loading="lazy"/>
                <span className="go" aria-hidden="true">
                  →
                </span>
              </figure>
              <span className="row">
                <span className="no">{card.no}</span>
                <h3>{card.title}</h3>
                <span className="where">{card.where}</span>
              </span>
              <p>{card.description}</p>
              <span className="best">{card.best}</span>
            </button>))}
        </div>
      </section>

      {/* 3. SEARCH BAND + LIVE FILTERS + RESULTS + STREET/SATELLITE MAP */}
      <section className="ditto-search-band" id="search" ref={bandSecRef}>
        <div className="ditto-band-media" id="bandMedia" ref={bandMediaRef}>
          <img src="/images/ditto/search-band.jpg" alt="Historic stone archways and fort ramparts looking across an Indian valley" loading="lazy"/>
        </div>
        <div className="ditto-band-shade"/>
        <div className="ditto-band-inner">
          <p className="kicker ditto-reveal">Search the map</p>
          <h2 className="ditto-reveal">
            Name a feeling,
            <br />
            <em>find the place.</em>
          </h2>

          <SearchAutocomplete
            value={q}
            onChange={(val) => {
              setQ(val);
              setVisibleCount(24);
            }}
            totalLabel={isFetching ? "Searching…" : `${totalMatched} ${totalMatched === 1 ? "place" : "places"}`}
          />

          <div className="ditto-search-chips ditto-reveal" id="searchChips">
            {QUICK_CHIPS.map((chip) => (<button key={chip.label} type="button" className="ditto-s-chip" onClick={() => {
                setStateCode(chip.stateCode);
                setQ(chip.q);
                setType("");
                setWave("");
                setWheelchairOnly(false);
                setVisibleCount(12);
            }}>
                {chip.label}
                <small>{chip.sub}</small>
              </button>))}
          </div>

          {/* Filter Strip */}
          <div className="relative z-30 mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <StateSelectDropdown
              ariaLabel="Filter by state"
              value={normalizedFilterState}
              states={statesList}
              includeAllOption
              allLabel={`All ${statesList.length || 36} States & UTs`}
              variant="dark"
              onChange={(nextCode) => {
                const norm = normalizeStateCode(nextCode);
                setStateCode(norm);
                setQ("");
                setVisibleCount(norm ? 300 : 12);
              }}
            />

            <select aria-label="Filter by place type" value={type} onChange={(e) => { setType(e.target.value); setVisibleCount(12); }} className="h-12 cursor-pointer rounded-full border border-[#f7f0e3]/45 bg-[#0f141e]/60 px-5 text-sm text-[#f7f0e3] backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b4552d]">
              <option value="" className="bg-[#0f1b2c] text-[#f7f0e3]">
                All place types
              </option>
              <option value="heritage" className="bg-[#0f1b2c] text-[#f7f0e3]">
                Heritage
              </option>
              <option value="fort_palace" className="bg-[#0f1b2c] text-[#f7f0e3]">
                Forts &amp; Palaces
              </option>
              <option value="temple_pilgrimage" className="bg-[#0f1b2c] text-[#f7f0e3]">
                Temples &amp; Pilgrimage
              </option>
              <option value="nature" className="bg-[#0f1b2c] text-[#f7f0e3]">
                Nature &amp; Lakes
              </option>
              <option value="wildlife" className="bg-[#0f1b2c] text-[#f7f0e3]">
                Wildlife &amp; Parks
              </option>
              <option value="beach" className="bg-[#0f1b2c] text-[#f7f0e3]">
                Beaches &amp; Coasts
              </option>
              <option value="hill_station" className="bg-[#0f1b2c] text-[#f7f0e3]">
                Hill Stations
              </option>
              <option value="waterfall" className="bg-[#0f1b2c] text-[#f7f0e3]">
                Waterfalls
              </option>
              <option value="museum" className="bg-[#0f1b2c] text-[#f7f0e3]">
                Museums
              </option>
            </select>

            <select aria-label="Filter by region" value={wave} onChange={(e) => setWave(e.target.value)} className="h-12 cursor-pointer rounded-full border border-[#f7f0e3]/45 bg-[#0f141e]/60 px-5 text-sm text-[#f7f0e3] backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b4552d]">
              <option value="" className="bg-[#0f1b2c] text-[#f7f0e3]">
                All regions
              </option>
              <option value="1" className="bg-[#0f1b2c] text-[#f7f0e3]">
                South India
              </option>
              <option value="2" className="bg-[#0f1b2c] text-[#f7f0e3]">
                West &amp; Central
              </option>
              <option value="3" className="bg-[#0f1b2c] text-[#f7f0e3]">
                North &amp; Himalayas
              </option>
              <option value="4" className="bg-[#0f1b2c] text-[#f7f0e3]">
                East &amp; Northeast
              </option>
              <option value="5" className="bg-[#0f1b2c] text-[#f7f0e3]">
                Islands &amp; Coasts
              </option>
            </select>
          </div>

          {/* Live Map & Places Results Panel */}
          <div className="mt-10 rounded-[24px] border border-[#ddcdaa] bg-[#f7f0e3] p-5 text-[#211a13] md:p-8">
            <div className="mb-6 flex flex-wrap items-center justify-end gap-4 border-b border-[#d9c9ac] pb-4">
              <div className="flex flex-wrap items-center gap-2.5">
                {selectedStateObj && (
                  <a href={`/states/${selectedStateObj.slug}`} className="rounded-full bg-[#b4552d] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[#fdf6ea] transition-colors hover:bg-[#8f3d1a]">
                    Open {selectedStateObj.name} guide →
                  </a>
                )}
                <a href="/states" className="rounded-full border border-[#c9b48d] px-5 py-2.5 text-xs font-medium uppercase tracking-[0.18em] text-[#211a13] transition-colors hover:bg-[#211a13] hover:text-[#f7f0e3]">
                  Browse all 36 States &amp; UTs →
                </a>
              </div>
            </div>

            <div className="grid gap-8 lg:grid-cols-12">
              <div className="lg:col-span-6">
                {isSearchError ? (<div role="alert" className="flex min-h-[300px] flex-col items-center justify-center rounded-[18px] border border-[#ddcdaa] bg-[#efe4d0] p-8 text-center">
                    <p className="font-serif text-2xl italic text-[#211a13]">
                      Unable to load destinations right now.
                    </p>
                    <p className="mt-2 text-sm text-[#55483a]">
                      Make sure the API server is running and click retry.
                    </p>
                    <button type="button" onClick={() => refetchSearch()} className="ditto-ghost-btn mt-5">
                      Retry search
                    </button>
                  </div>) : isFetching && places.length === 0 ? (<div className="grid gap-4 sm:grid-cols-2">
                    {[1, 2, 3, 4].map((n) => (<div key={n} className="h-56 animate-pulse rounded-[18px] border border-[#ddcdaa] bg-[#efe4d0]"/>))}
                  </div>) : places.length === 0 ? (<div className="flex min-h-[300px] flex-col items-center justify-center rounded-[18px] border border-[#ddcdaa] bg-[#efe4d0] p-8 text-center">
                    <p className="font-serif text-2xl italic text-[#211a13]">
                      Nothing matches those filters yet.
                    </p>
                    <p className="mt-2 text-sm text-[#55483a]">
                      Try clearing a filter or searching by state, river, or fort.
                    </p>
                    <button type="button" onClick={() => {
                setQ("");
                setStateCode("");
                setType("");
                setWave("");
                setWheelchairOnly(false);
            }} className="ditto-ghost-btn mt-5">
                      Show all places
                    </button>
                  </div>) : (<div className="space-y-4">
                    <div className="grid max-h-[540px] gap-4 overflow-y-auto pr-1 sm:grid-cols-2">
                    {places.slice(0, visibleCount).map((p) => {
                const photo = p.photos?.[0]?.url;
                return (<Link key={p.slug} href={`/places/${p.slug}`} className="group flex flex-col overflow-hidden rounded-[18px] border border-[#ddcdaa] bg-[#efe4d0] transition-colors hover:border-[#b4552d]">
                          <div className="aspect-[16/10] w-full overflow-hidden bg-[#d9c9ac]/40">
                            <PlaceCardImage
                              src={photo}
                              placeName={formatPlaceName(p.name.en)}
                              fallbackLabel={formatSlugTitle(p.districtSlug)}
                              alt={`${formatPlaceName(p.name.en)}, ${formatSlugTitle(p.districtSlug)}, ${p.stateCode}`}
                              className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                            />
                          </div>
                          <div className="flex flex-1 flex-col p-4">
                            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#8f3d1a]">
                              {formatPlaceType(p.type)} · {p.stateCode}
                            </p>
                            <h4 className="mt-1 font-serif text-2xl font-normal text-[#211a13]">
                              {formatPlaceName(p.name.en)}
                            </h4>
                            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#55483a]">
                              {p.keyNotes?.description?.value ||
                        `Explore ${formatSlugTitle(p.districtSlug)}, ${p.stateCode}.`}
                            </p>
                          </div>
                        </Link>);
            })}
                    </div>
                    {places.length > visibleCount && (<button type="button" onClick={() => setVisibleCount((c) => c + 12)} className="ditto-ghost-btn w-full">
                        Show more places ({places.length - visibleCount} remaining)
                      </button>)}
                  </div>)}
              </div>

              <div className="lg:col-span-6">
                <ErrorBoundary componentName="HomeAtlasMap" title="Interactive map temporarily unavailable">
                  <IndiaMapLibre places={places} heightClass="h-[540px]"/>
                </ErrorBoundary>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. JOURNEYS */}
      <section className="ditto-journeys" id="journeys">
        <div className="ditto-sec-head ditto-reveal">
          <p className="kicker">Journeys &amp; stories</p>
          <h2>
            Routes worth <em>the road</em>
          </h2>
          <p>
            Slow loops our planners return to — each one starts with a single unhurried morning.
          </p>
        </div>

        <div className="ditto-j-row" id="jRow" ref={jRowRef}>
          {JOURNEYS.map((j) => (<article key={j.titlePrefix} className="ditto-j-card">
              <figure>
                <img src={j.image} alt={j.alt} loading="lazy"/>
                <span className="days-tag">{j.daysTag}</span>
              </figure>
              <p className="route">{j.route}</p>
              <h3>
                {j.titlePrefix} <em>{j.titleEm}</em>
              </h3>
              <p>{j.description}</p>
              <Link className="j-link" href={`/planner?state=${j.stateCode}`}>
                Plan this route{" "}
                <span className="arr" aria-hidden="true">
                  →
                </span>
              </Link>
            </article>))}
        </div>

        <div className="ditto-j-nav">
          <button type="button" id="jPrev" aria-label="Previous journeys" onClick={() => scrollJourneys(-1)}>
            ←
          </button>
          <button type="button" id="jNext" aria-label="More journeys" onClick={() => scrollJourneys(1)}>
            →
          </button>
        </div>
      </section>
    </div>);
}
