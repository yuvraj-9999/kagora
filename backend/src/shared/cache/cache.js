import { redis } from "../../integrations/redis/redis.client.js";
import { logSafeError } from "../logging/safeError.js";

export const getOrSetCache = async (key, fetchData, ttl) => {
    try {
        const cached = await redis.get(key);
        if (cached) {
            return cached;
        }
    } catch (error) {
        logSafeError("Redis cache read failed:", error);
    }

    const data = await fetchData();

    try {
        await redis.set(key, data, {
            ex: ttl,
        });
    } catch (error) {
        logSafeError("Redis cache write failed:", error);
    }

    return data;
};
