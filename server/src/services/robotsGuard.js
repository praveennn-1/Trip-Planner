import { cache } from "../db/redis.js";
import { env } from "../config/env.js";
const ALLOWED_API_HOSTS = new Set([
    "overpass-api.de",
    "nominatim.openstreetmap.org",
    "query.wikidata.org",
    "en.wikipedia.org",
    "en.wikivoyage.org",
    "api.data.gov.in",
    "api.open-meteo.com",
    "router.project-osrm.org",
    "api.openrouteservice.org",
    "www.geoboundaries.org",
]);
export async function isUrlAllowedByRobots(targetUrl) {
    const parsed = new URL(targetUrl);
    if (ALLOWED_API_HOSTS.has(parsed.hostname)) {
        return true;
    }
    const cacheKey = `robots:${parsed.origin}`;
    let robotsTxt = await cache.get(cacheKey);
    if (robotsTxt === null) {
        try {
            const res = await fetch(`${parsed.origin}/robots.txt`, {
                headers: { "User-Agent": env.OSM_USER_AGENT },
                signal: AbortSignal.timeout(4000),
            });
            robotsTxt = res.ok ? await res.text() : "";
        }
        catch {
            robotsTxt = "Disallow: /";
        }
        await cache.set(cacheKey, robotsTxt, 86400);
    }
    const lines = robotsTxt.split(/\r?\n/);
    let inWildcard = false;
    for (const raw of lines) {
        const line = raw.split("#")[0].trim();
        if (!line)
            continue;
        if (/^User-agent:\s*\*/i.test(line)) {
            inWildcard = true;
            continue;
        }
        if (/^User-agent:/i.test(line)) {
            inWildcard = false;
            continue;
        }
        if (inWildcard && /^Disallow:\s*(.+)$/i.test(line)) {
            const rule = line.replace(/^Disallow:\s*/i, "").trim();
            if (rule === "/" || (rule && parsed.pathname.startsWith(rule))) {
                return false;
            }
        }
    }
    return true;
}
