import { MeiliSearch } from "meilisearch";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";
let meiliClient = null;
export function getMeiliClient() {
    if (env.SEARCH_PROVIDER !== "meilisearch" || env.NODE_ENV === "test") {
        return null;
    }
    if (!meiliClient) {
        meiliClient = new MeiliSearch({
            host: env.MEILISEARCH_HOST,
            apiKey: env.MEILISEARCH_API_KEY,
        });
    }
    return meiliClient;
}
export async function checkMeiliHealth() {
    const client = getMeiliClient();
    if (!client)
        return false;
    try {
        const health = await client.health();
        return health.status === "available";
    }
    catch (err) {
        logger.debug({ err }, "Meilisearch health check failed");
        return false;
    }
}
