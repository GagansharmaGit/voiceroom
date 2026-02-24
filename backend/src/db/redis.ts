import { createClient, RedisClientType } from "redis";
import logger from "../utils/logger.js";

let redisClient: RedisClientType;

import { config } from "../config/env.js";

export async function connectRedis() {
  try {
    const url = config.db.redisUrl;

    redisClient = createClient({ url });

    redisClient.on("error", (err) => {
      logger.error("Redis error:", err);
    });

    redisClient.on("connect", () => {
      logger.info("✅ Redis connected successfully");
    });

    await redisClient.connect();

    return redisClient;
  } catch (error) {
    logger.error("Redis connection failed:", error);
    throw error;
  }
}

export function getRedisClient() {
  return redisClient;
}
