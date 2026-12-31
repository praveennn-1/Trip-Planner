"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronDown, Search } from "lucide-react";
import { STATES_AND_UTS, normalizeStateCode } from "@bharatyatra/shared";

export function StateSelectDropdown({
  value,
  onChange,
  states,
  includeAllOption = false,
  allLabel = "All 36 States & UTs",
  variant = "dark",
  id,
  ariaLabel = "Filter by state or union territory",
}) {
  const [open, setOpen] = useState(false);
  const [filterText, setFilterText] = useState("");
  const containerRef = useRef(null);
  const searchInputRef = useRef(null);

  const normalizedValue = normalizeStateCode(value);

  const options = useMemo(() => {
    const source =
      Array.isArray(states) && states.length >= 36
        ? states.map((s) => ({
            code: normalizeStateCode(s.code) || String(s.code || "").toUpperCase(),
            name: s.name?.en || s.name || s.code,
            kind: s.kind || "state",
          }))
        : STATES_AND_UTS.map((s) => ({
            code: s.code,
            name: s.name,
            kind: s.kind,
          }));
    const seen = new Set();
    const deduped = [];
    for (const item of source) {
      if (!item.code || seen.has(item.code)) continue;
      seen.add(item.code);
      deduped.push(item);
    }
    deduped.sort((a, b) => a.name.localeCompare(b.name));
    return deduped;
  }, [states]);

  const filtered = useMemo(() => {
    const needle = filterText.trim().toLowerCase();
    if (!needle) return options;
    return options.filter(
      (o) =>
        o.name.toLowerCase().includes(needle) ||
        o.code.toLowerCase().includes(needle) ||
        (o.kind === "union_territory" && "ut union territory".includes(needle)),
    );
  }, [options, filterText]);

  const selected = options.find((o) => o.code === normalizedValue);

  useEffect(() => {
    if (!open) return;
    const onOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    window.setTimeout(() => searchInputRef.current?.focus(), 0);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const triggerClass =
    variant === "dark"
      ? "flex h-12 w-full cursor-pointer items-center justify-between gap-2 rounded-full border border-[#f7f0e3]/45 bg-[#0f141e]/60 px-5 text-left text-sm text-[#f7f0e3] backdrop-blur-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b4552d]"
      : "flex w-full cursor-pointer items-center justify-between gap-2 border-b border-[#c9b48d] bg-transparent pb-2 text-left font-serif text-2xl text-[var(--ink)] focus-visible:outline-none focus-visible:border-[var(--copper)]";

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        id={id}
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          setOpen((v) => !v);
          setFilterText("");
        }}
        className={triggerClass}
      >
        <span className="truncate">
          {selected
            ? `${selected.name} (${selected.code})`
            : includeAllOption
              ? allLabel
              : "Select state or UT"}
        </span>
        <ChevronDown
          className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          className="absolute left-0 right-0 top-full z-[90] mt-2 overflow-hidden rounded-[18px] border border-[#c9b48d] bg-[#f7f0e3] text-[#211a13] shadow-2xl"
        >
          <div className="flex items-center gap-2 border-b border-[#d9c9ac] bg-[#efe4d0] px-3 py-2">
            <Search className="h-3.5 w-3.5 shrink-0 text-[#8f3d1a]" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="text"
              value={filterText}
              onChange={(e) => setFilterText(e.target.value)}
              placeholder="Type state or code (e.g. DL, HP, Kerala)…"
              className="w-full bg-transparent text-xs text-[#211a13] placeholder:text-[#55483a]/70 focus:outline-none"
            />
          </div>

          <div className="max-h-[60vh] overflow-y-auto overscroll-contain p-1.5">
            {includeAllOption && !filterText.trim() && (
              <button
                type="button"
                role="option"
                aria-selected={!normalizedValue}
                onClick={() => {
                  onChange("");
                  setOpen(false);
                }}
                className={`flex w-full items-center justify-between rounded-[12px] px-3 py-2 text-left text-sm transition-colors ${
                  !normalizedValue
                    ? "bg-[#b4552d] text-[#fdf6ea]"
                    : "text-[#211a13] hover:bg-[#efe4d0]"
                }`}
              >
                <span>{allLabel}</span>
                {!normalizedValue && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
              </button>
            )}

            {filtered.length === 0 ? (
              <p className="px-3 py-4 text-center text-xs text-[#55483a]">
                No state or UT matches &ldquo;{filterText}&rdquo;.
              </p>
            ) : (
              filtered.map((opt) => {
                const isSelected = opt.code === normalizedValue;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.code);
                      setOpen(false);
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-[12px] px-3 py-2 text-left text-sm transition-colors ${
                      isSelected
                        ? "bg-[#b4552d] text-[#fdf6ea]"
                        : "text-[#211a13] hover:bg-[#efe4d0]"
                    }`}
                  >
                    <span className="truncate">
                      {opt.name} ({opt.code})
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      <span
                        className={`text-[10px] uppercase tracking-[0.12em] ${
                          isSelected ? "text-[#fdf6ea]/85" : "text-[#8f3d1a]"
                        }`}
                      >
                        {opt.kind === "union_territory" ? "UT" : "State"}
                      </span>
                      {isSelected && <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
