"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import { formatPlaceType, formatSlugTitle } from "@/lib/format";

function highlightMatch(text, query) {
  const raw = String(text || "");
  const q = String(query || "").trim();
  if (!q) return raw;
  const idx = raw.toLowerCase().indexOf(q.toLowerCase());
  if (idx === -1) return raw;
  return (
    <>
      {raw.slice(0, idx)}
      <mark className="rounded bg-[#eec39f]/70 px-0.5 text-[#211a13]">
        {raw.slice(idx, idx + q.length)}
      </mark>
      {raw.slice(idx + q.length)}
    </>
  );
}

export function SearchAutocomplete({
  value,
  onChange,
  onSelectPlace,
  totalLabel,
  placeholder = "Search places, villages, temples, forts, or districts…",
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState([]);
  const [totalMatches, setTotalMatches] = useState(0);
  const [activeIndex, setActiveIndex] = useState(-1);
  const containerRef = useRef(null);
  const abortRef = useRef(null);

  useEffect(() => {
    const q = value.trim();
    if (!q) {
      setItems([]);
      setTotalMatches(0);
      setLoading(false);
      return;
    }

    setLoading(true);
    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const ctrl = new AbortController();
      abortRef.current = ctrl;
      try {
        const res = await fetch(
          `/api/v1/places/suggest?q=${encodeURIComponent(q)}&limit=10`,
          { signal: ctrl.signal },
        );
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        setItems(Array.isArray(data.items) ? data.items : []);
        setTotalMatches(Number(data.total || 0));
        setActiveIndex(-1);
      } catch (err) {
        if (err?.name !== "AbortError") {
          setItems([]);
          setTotalMatches(0);
        }
      } finally {
        if (!ctrl.signal.aborted) setLoading(false);
      }
    }, 200);

    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [value]);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [open]);

  const handleKeyDown = (e) => {
    if (!open || items.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter" && activeIndex >= 0 && items[activeIndex]) {
      e.preventDefault();
      const chosen = items[activeIndex];
      setOpen(false);
      if (onSelectPlace) onSelectPlace(chosen);
      else window.location.href = `/places/${chosen.slug}`;
    } else if (e.key === "Escape") {
      setOpen(false);
    }
  };

  const showPanel = open && value.trim().length > 0;

  return (
    <div ref={containerRef} className="relative z-40">
      <div className="ditto-search-box ditto-reveal">
        {loading ? (
          <Loader2 className="h-5 w-5 shrink-0 animate-spin text-[#8f3d1a]" aria-hidden="true" />
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="11" cy="11" r="7" fill="none" stroke="#8f3d1a" strokeWidth="1.8" />
            <path d="M16.5 16.5 21 21" stroke="#8f3d1a" strokeWidth="1.8" strokeLinecap="round" />
          </svg>
        )}
        <input
          id="searchInput"
          type="search"
          placeholder={placeholder}
          aria-label="Search destinations"
          aria-autocomplete="list"
          aria-expanded={showPanel}
          autoComplete="off"
          value={value}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          onChange={(e) => {
            onChange(e.target.value);
            setOpen(true);
          }}
        />
        <span className="count" id="searchCount" aria-live="polite">
          {totalLabel}
        </span>
      </div>

      {showPanel && (
        <div
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 top-full z-[100] mt-2 overflow-hidden rounded-[20px] border border-[#c9b48d] bg-[#f7f0e3] text-[#211a13] shadow-2xl"
        >
          {loading && items.length === 0 ? (
            <p className="px-5 py-4 text-sm text-[#55483a]">Searching across India…</p>
          ) : items.length === 0 ? (
            <p className="px-5 py-4 text-sm text-[#55483a]">
              No results found for &ldquo;{value.trim()}&rdquo;.
            </p>
          ) : (
            <ul className="max-h-[60vh] divide-y divide-[#ddcdaa] overflow-y-auto">
              {items.map((item, idx) => (
                <li key={item.slug}>
                  <a
                    href={`/places/${item.slug}`}
                    role="option"
                    aria-selected={idx === activeIndex}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => setOpen(false)}
                    className={`flex items-center justify-between gap-3 px-5 py-3 text-left transition-colors ${
                      idx === activeIndex ? "bg-[#efe4d0]" : "hover:bg-[#efe4d0]/70"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[#211a13]">
                        {highlightMatch(item.name, value)}
                        {item.localName ? (
                          <span className="ml-2 text-xs font-normal text-[#55483a]">
                            ({highlightMatch(item.localName, value)})
                          </span>
                        ) : null}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-[#55483a]">
                        {formatPlaceType(item.type)} · {formatSlugTitle(item.districtSlug)} ·{" "}
                        {item.stateCode}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-[#c9b48d] px-2.5 py-0.5 text-[10px] uppercase tracking-[0.12em] text-[#8f3d1a]">
                      {item.status}
                    </span>
                  </a>
                </li>
              ))}
              {totalMatches > items.length && (
                <li>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="w-full bg-[#efe4d0] px-5 py-2.5 text-center text-xs font-semibold uppercase tracking-[0.14em] text-[#8f3d1a] hover:bg-[#e5d4b6]"
                  >
                    See all {totalMatches} results below ↓
                  </button>
                </li>
              )}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
