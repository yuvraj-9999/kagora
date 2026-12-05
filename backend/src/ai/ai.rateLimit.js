import rateLimit from "express-rate-limit";

export const SENSEI_RATE_LIMIT_MESSAGE =
    "You've sent a few requests in a short time. Please give Sensei a moment, and we'll continue our conversation.";

export const SENSEI_RATE_LIMIT_WINDOWS = Object.freeze([
    {
        name: "1m",
        windowMs: 60 * 1000,
        limit: 5,
    },
    {
        name: "10m",
        windowMs: 10 * 60 * 1000,
        limit: 20,
    },
    {
        name: "1h",
        windowMs: 60 * 60 * 1000,
        limit: 60,
    },
]);

/**
 * Fail closed if the rate limiter is ever invoked before authMiddleware populates req.user.id.
 */
export const requireAuthenticatedRateLimitUser = (req, res, next) => {
    if (!req.user?.id) {
        return res.status(401).json({
            success: false,
            message: "Authentication required",
        });
    }

    return next();
};

/**
 * Create independent fixed-window rate limiters keyed per authenticated user.
 * Ordered smallest-window-first so short bursts are rejected before incrementing larger windows.
 * Supply `createStore` when migrating from process-local MemoryStore to a shared Redis store.
 */
export const createSenseiRateLimiters = ({
    windows = SENSEI_RATE_LIMIT_WINDOWS,
    createStore,
} = {}) => {
    const limiters = windows.map(({ name, windowMs, limit }) =>
        rateLimit({
            windowMs,
            limit,
            standardHeaders: true,
            legacyHeaders: false,
            requestPropertyName: `senseiRateLimit_${name}`,
            ...(typeof createStore === "function"
                ? { store: createStore({ name, windowMs, limit }) }
                : {}),
            keyGenerator: (req) => `sensei:${name}:user:${String(req.user.id)}`,
            handler: (req, res) => {
                res.status(429).json({
                    success: false,
                    message: SENSEI_RATE_LIMIT_MESSAGE,
                });
            },
        })
    );

    return [requireAuthenticatedRateLimitUser, ...limiters];
};

export const senseiRateLimiters = createSenseiRateLimiters();
