"use client";

import { useEffect, useState } from "react";
import { Cloud, CloudFog, CloudRain, CloudSun, RefreshCw, Sun } from "lucide-react";

function getWeatherCondition(code) {
  if (code === 0) return { label: "Clear", Icon: Sun };
  if (code >= 1 && code <= 3) return { label: "Partly Cloudy", Icon: CloudSun };
  if (code >= 45 && code <= 48) return { label: "Fog", Icon: CloudFog };
  if (code >= 51 && code <= 82) return { label: "Rain", Icon: CloudRain };
  if (code >= 95) return { label: "Storm", Icon: CloudRain };
  return { label: "Cloudy", Icon: Cloud };
}

function formatForecastDate(isoDate, index) {
  if (index === 0) return "Today";
  if (index === 1) return "Tomorrow";
  const parsed = new Date(`${isoDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  return parsed.toLocaleDateString("en-IN", {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export function WeatherForecastCard({ lat, lng, placeName, initialDays = [] }) {
  const [days, setDays] = useState(initialDays);
  const [loading, setLoading] = useState(initialDays.length === 0);
  const [error, setError] = useState(null);
  const [retryTick, setRetryTick] = useState(0);

  useEffect(() => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
    let active = true;
    setLoading(true);
    setError(null);

    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto&forecast_days=5`;
    fetch(url)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!active) return;
        const list = (data.daily?.time ?? []).map((date, i) => ({
          date,
          tempMaxC: Math.round(data.daily.temperature_2m_max?.[i] ?? 0),
          tempMinC: Math.round(data.daily.temperature_2m_min?.[i] ?? 0),
          precipitationMm: Number((data.daily.precipitation_sum?.[i] ?? 0).toFixed(1)),
          weatherCode: data.daily.weathercode?.[i] ?? 1,
        }));
        setDays(list);
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Live forecast temporarily unavailable.");
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [lat, lng, retryTick]);

  return (
    <div className="rounded-[20px] border border-[#ddcdaa] bg-[var(--cream-2)] p-5 text-[var(--ink)]">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-serif text-xl font-normal text-[var(--ink)]">
          <CloudSun className="h-4 w-4 shrink-0 text-[var(--copper-deep)]" aria-hidden="true" />
          <span>5-Day Weather Forecast{placeName ? ` — ${placeName}` : ""}</span>
        </h2>
        <button
          type="button"
          onClick={() => setRetryTick((t) => t + 1)}
          aria-label="Refresh weather forecast"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[#c9b48d] text-[var(--ink-soft)] transition-colors hover:border-[var(--copper)] hover:text-[var(--ink)]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} aria-hidden="true" />
        </button>
      </div>

      {loading && days.length === 0 ? (
        <div className="mt-4 space-y-2" aria-busy="true" aria-label="Loading weather forecast">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-[12px] bg-[#e6dac3]" />
          ))}
        </div>
      ) : error && days.length === 0 ? (
        <div className="mt-4 rounded-[12px] border border-[#d9c9ac] bg-[var(--cream)] p-4 text-xs text-[var(--ink-soft)]">
          <p>{error}</p>
          <button
            type="button"
            onClick={() => setRetryTick((t) => t + 1)}
            className="mt-2 font-medium text-[var(--copper-deep)] underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      ) : (
        <div className="mt-4 space-y-2 text-xs tabular-nums">
          {days.map((d, idx) => {
            const { label, Icon } = getWeatherCondition(d.weatherCode);
            return (
              <div
                key={d.date}
                className="flex items-center justify-between gap-2 rounded-[12px] border border-[#ddcdaa] bg-[var(--cream)] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0 text-[var(--copper-deep)]" aria-hidden="true" />
                  <span className="font-medium text-[var(--ink)]">
                    {formatForecastDate(d.date, idx)}
                  </span>
                  <span className="hidden text-[var(--ink-soft)] sm:inline">{label}</span>
                </div>
                <span className="text-[var(--ink)]">
                  {d.tempMinC}°C – {d.tempMaxC}°C · {d.precipitationMm} mm
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
