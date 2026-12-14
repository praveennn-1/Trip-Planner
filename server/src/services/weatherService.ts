import { env } from "../config/env.js";
import { cache } from "../db/redis.js";

export interface WeatherForecastDay {
  date: string;
  tempMaxC: number;
  tempMinC: number;
  precipitationMm: number;
  weatherCode: number;
}

export async function getOpenMeteoForecast(
  lat: number,
  lng: number,
): Promise<{ source: string; days: WeatherForecastDay[] }> {
  const key = `cache:weather:${lat.toFixed(2)}:${lng.toFixed(2)}`;
  const cached = await cache.get(key);
  if (cached) {
    return JSON.parse(cached) as { source: string; days: WeatherForecastDay[] };
  }

  if (env.NODE_ENV === "test") {
    return {
      source: "open-meteo-test-stub",
      days: [
        {
          date: new Date().toISOString().slice(0, 10),
          tempMaxC: 29,
          tempMinC: 20,
          precipitationMm: 0,
          weatherCode: 1,
        },
      ],
    };
  }

  try {
    const url = `${env.OPEN_METEO_BASE_URL}/forecast?latitude=${lat}&longitude=${lng}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weathercode&timezone=Asia%2FKolkata&forecast_days=5`;
    const res = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (!res.ok) throw new Error(`Open-Meteo ${res.status}`);
    const data = (await res.json()) as {
      daily?: {
        time: string[];
        temperature_2m_max: number[];
        temperature_2m_min: number[];
        precipitation_sum: number[];
        weathercode: number[];
      };
    };
    const days: WeatherForecastDay[] = (data.daily?.time ?? []).map((date, i) => ({
      date,
      tempMaxC: data.daily!.temperature_2m_max[i],
      tempMinC: data.daily!.temperature_2m_min[i],
      precipitationMm: data.daily!.precipitation_sum[i],
      weatherCode: data.daily!.weathercode[i],
    }));
    const payload = { source: "Open-Meteo (CC-BY-4.0)", days };
    await cache.set(key, JSON.stringify(payload), 21600);
    return payload;
  } catch {
    return { source: "Open-Meteo unavailable", days: [] };
  }
}
