import "dotenv/config";
import { Redis } from "ioredis";

export const redis = new Redis(process.env.REDIS_URL!);

redis.on("connect", () => {
  console.log("Redis connected successfully");
});

redis.on("error", (error) => {
  console.log("Redis error:", error.message);
});