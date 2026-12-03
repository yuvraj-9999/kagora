import rateLimit from "express-rate-limit";

const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

/**
 * NOTE: Uses express-rate-limit's default process-local MemoryStore.
 * In a single-instance deployment this enforces per-IP limits reliably with zero external runtime failure risk.
 * For horizontal multi-instance production deployments behind a load balancer, replace the store with a shared
 * Redis store (e.g. rate-limit-redis over ioredis or Upstash Redis) so limits are enforced globally across instances.
 */
export const createAuthRateLimiter = ({ windowMs = FIFTEEN_MINUTES_MS, limit, message }) =>
    rateLimit({
        windowMs,
        limit,
        standardHeaders: true,
        legacyHeaders: false,
        handler: (req, res) => {
            res.status(429).json({
                success: false,
                message,
            });
        },
    });

export const registerLimiter = createAuthRateLimiter({
    limit: 5,
    message: "Too many registration attempts. Please try again later.",
});

export const loginLimiter = createAuthRateLimiter({
    limit: 10,
    message: "Too many login attempts. Please try again later.",
});

export const verifyEmailLimiter = createAuthRateLimiter({
    limit: 10,
    message: "Too many email verification attempts. Please try again later.",
});

export const resendVerificationLimiter = createAuthRateLimiter({
    limit: 3,
    message: "Too many verification email requests. Please try again later.",
});

export const forgotPasswordLimiter = createAuthRateLimiter({
    limit: 5,
    message: "Too many password reset requests. Please try again later.",
});

export const resetPasswordLimiter = createAuthRateLimiter({
    limit: 10,
    message: "Too many password reset attempts. Please try again later.",
});
