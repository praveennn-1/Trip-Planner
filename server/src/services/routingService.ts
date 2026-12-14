import crypto from "node:crypto";
import { haversineKm } from "@bharatyatra/shared";
import { env } from "../config/env.js";
import { cache } from "../db/redis.js";

export interface RouteLegResult {
  distanceKm: number;
  durationMinutes: number;
  source: "osrm" | "openrouteservice" | "haversine_fallback";
}

export async function computeRouteLeg(
  from: [number, number], // [lng, lat]
  to: [number, number],
): Promise<RouteLegResult> {
  if (from[0] === to[0] && from[1] === to[1]) {
    return { distanceKm: 0, durationMinutes: 0, source: "haversine_fallback" };
  }

  const keyRaw = `${from[0].toFixed(4)},${from[1].toFixed(4)}->${to[0].toFixed(4)},${to[1].toFixed(4)}:${env.ROUTING_PROVIDER}`;
  const cacheKey = `cache:route:${crypto.createHash("sha1").update(keyRaw).digest("hex")}`;
  const cached = await cache.get(cacheKey);
  if (cached) {
    return JSON.parse(cached) as RouteLegResult;
  }

  if (env.NODE_ENV !== "test" && env.ROUTING_PROVIDER === "osrm") {
    try {
      const url = `${env.OSRM_BASE_URL}/route/v1/driving/${from[0]},${from[1]};${to[0]},${to[1]}?overview=false`;
      const res = await fetch(url, {
        headers: { "User-Agent": env.OSM_USER_AGENT },
        signal: AbortSignal.timeout(4000),
      });
      if (res.ok) {
        const data = (await res.json()) as {
          routes?: Array<{ distance: number; duration: number }>;
        };
        const route = data.routes?.[0];
        if (route) {
          const result: RouteLegResult = {
            distanceKm: Math.round((route.distance / 1000) * 10) / 10,
            durationMinutes: Math.max(5, Math.round(route.duration / 60)),
            source: "osrm",
          };
          await cache.set(cacheKey, JSON.stringify(result), 604800);
          return result;
        }
      }
    } catch {
      // Fall back to Haversine road-factor estimate
    }
  }

  if (
    env.NODE_ENV !== "test" &&
    env.ROUTING_PROVIDER === "openrouteservice" &&
    env.OPENROUTESERVICE_API_KEY
  ) {
    try {
      const res = await fetch(
        "https://api.openrouteservice.org/v2/directions/driving-car",
        {
          method: "POST",
          headers: {
            Authorization: env.OPENROUTESERVICE_API_KEY,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ coordinates: [from, to] }),
          signal: AbortSignal.timeout(4000),
        },
      );
      if (res.ok) {
        const data = (await res.json()) as {
          routes?: Array<{ summary: { distance: number; duration: number } }>;
        };
        const summary = data.routes?.[0]?.summary;
        if (summary) {
          const result: RouteLegResult = {
            distanceKm: Math.round((summary.distance / 1000) * 10) / 10,
            durationMinutes: Math.max(5, Math.round(summary.duration / 60)),
            source: "openrouteservice",
          };
          await cache.set(cacheKey, JSON.stringify(result), 604800);
          return result;
        }
      }
    } catch {
      // Fall back to Haversine
    }
  }

  const straightKm = haversineKm(from[1], from[0], to[1], to[0]);
  const roadKm = Math.round(straightKm * 1.28 * 10) / 10;
  const durationMinutes = Math.max(5, Math.round((roadKm / 42) * 60));
  const fallback: RouteLegResult = {
    distanceKm: roadKm,
    durationMinutes,
    source: "haversine_fallback",
  };
  await cache.set(cacheKey, JSON.stringify(fallback), 604800);
  return fallback;
}
