import IORedis from "ioredis";
import env from "../../config/env.js";
import { logSafeError } from "../../shared/logging/safeError.js";

export const bullmqConnection = new IORedis(
    env.REDIS_URL,
    {
        maxRetriesPerRequest: null,
    }
);
bullmqConnection.on("connect", () => {
    console.log("Redis: connected");
});

bullmqConnection.on("ready", () => {
    console.log("Redis: ready");
});

bullmqConnection.on("reconnecting", (delay) => {
    console.log(`Redis: reconnecting in ${delay}ms`);
});

bullmqConnection.on("error", (error) => {
    logSafeError("Redis connection error:", error);
});

bullmqConnection.on("close", () => {
    console.log("Redis: connection closed");
});