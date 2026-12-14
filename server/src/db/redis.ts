import { Redis } from "ioredis";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

export interface CacheClient {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;
  del(key: string): Promise<void>;
  incrByFloat(key: string, amount: number, ttlSeconds?: number): Promise<number>;
  isRedisConnected(): boolean;
}

class InMemoryCache implements CacheClient {
  private store = new Map<string, { value: string; expiresAt: number | null }>();

  async get(key: string): Promise<string | null> {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.value;
  }

  async set(key: string, value: string, ttlSeconds?: number): Promise<void> {
    this.store.set(key, {
      value,
      expiresAt: ttlSeconds ? Date.now() + ttlSeconds * 1000 : null,
    });
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
  }

  async incrByFloat(key: string, amount: number, ttlSeconds?: number): Promise<number> {
    const current = Number((await this.get(key)) ?? "0");
    const next = current + amount;
    await this.set(key, String(next), ttlSeconds);
    return next;
  }

  isRedisConnected(): boolean {
    return false;
  }
}

let redisInstance: Redis | null = null;
let redisReady = false;
const fallbackCache = new InMemoryCache();

export function getRedisConnection(): Redis | null {
  if (env.NODE_ENV === "test" || env.USE_IN_MEMORY_DB) return null;
  if (!redisInstance) {
    redisInstance = new Redis(env.REDIS_URL, {
      maxRetriesPerRequest: null,
      lazyConnect: true,
      retryStrategy: (times) => (times > 2 ? null : Math.min(times * 200, 1000)),
    });
    redisInstance.on("ready", () => {
      redisReady = true;
      logger.info("Redis connection ready");
    });
    redisInstance.on("error", (err) => {
      redisReady = false;
      logger.warn({ err: err.message }, "Redis unavailable; using in-memory fallback");
    });
    redisInstance.connect().catch(() => {
      redisReady = false;
    });
  }
  return redisReady ? redisInstance : null;
}

export const cache: CacheClient = {
  async get(key) {
    const client = getRedisConnection();
    if (client) return client.get(key);
    return fallbackCache.get(key);
  },
  async set(key, value, ttlSeconds) {
    const client = getRedisConnection();
    if (client) {
      if (ttlSeconds) {
        await client.set(key, value, "EX", ttlSeconds);
      } else {
        await client.set(key, value);
      }
      return;
    }
    await fallbackCache.set(key, value, ttlSeconds);
  },
  async del(key) {
    const client = getRedisConnection();
    if (client) {
      await client.del(key);
      return;
    }
    await fallbackCache.del(key);
  },
  async incrByFloat(key, amount, ttlSeconds) {
    const client = getRedisConnection();
    if (client) {
      const val = Number(await client.incrbyfloat(key, amount));
      if (ttlSeconds) await client.expire(key, ttlSeconds);
      return val;
    }
    return fallbackCache.incrByFloat(key, amount, ttlSeconds);
  },
  isRedisConnected() {
    return redisReady;
  },
};

export async function disconnectRedis(): Promise<void> {
  if (redisInstance) {
    await redisInstance.quit().catch(() => undefined);
    redisInstance = null;
    redisReady = false;
  }
}
