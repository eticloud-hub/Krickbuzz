import { Redis } from "ioredis";
import { env } from "../../config/env.js";
import { logger } from "../../utils/logger.js";

class RedisCache {
  private client: Redis | null = null;
  private isEnabled = false;

  constructor() {
    if (env.REDIS_URL) {
      try {
        this.client = new Redis(env.REDIS_URL, {
          maxRetriesPerRequest: 1,
          retryStrategy: (times) => {
            if (times > 3) {
              this.isEnabled = false;
              return null; // stop retrying
            }
            return Math.min(times * 100, 2000);
          },
        });

        this.client.on("error", (err) => {
          logger.error({ err }, "Redis cache error");
          this.isEnabled = false;
        });

        this.client.on("connect", () => {
          this.isEnabled = true;
          logger.info("Redis cache connected");
        });
      } catch (err) {
        logger.error({ err }, "Failed to initialize Redis cache");
        this.isEnabled = false;
      }
    }
  }

  async getOrSet<T>(
    key: string,
    fetcher: () => Promise<T>,
    ttlSeconds: number
  ): Promise<T> {
    if (!this.isEnabled || !this.client) {
      return fetcher();
    }

    try {
      const cached = await this.client.get(key);
      if (cached) {
        return JSON.parse(cached) as T;
      }

      const result = await fetcher();
      await this.client.set(key, JSON.stringify(result), "EX", ttlSeconds);
      return result;
    } catch (err) {
      logger.warn({ err, key }, "Redis cache getOrSet failed; failing open");
      return fetcher(); // fail open
    }
  }

  async invalidate(key: string): Promise<void> {
    if (!this.isEnabled || !this.client) return;
    try {
      await this.client.del(key);
    } catch (err) {
      logger.warn({ err, key }, "Redis cache invalidate failed");
    }
  }
}

export const cache = new RedisCache();
