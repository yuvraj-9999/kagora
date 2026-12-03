import env from "../../config/env.js";

export const REFRESH_TOKEN_COOKIE_NAME = "refreshToken";

const DURATION_UNITS_MS = {
    ms: 1,
    msec: 1,
    msecs: 1,
    millisecond: 1,
    milliseconds: 1,
    s: 1000,
    sec: 1000,
    secs: 1000,
    second: 1000,
    seconds: 1000,
    m: 60 * 1000,
    min: 60 * 1000,
    mins: 60 * 1000,
    minute: 60 * 1000,
    minutes: 60 * 1000,
    h: 60 * 60 * 1000,
    hr: 60 * 60 * 1000,
    hrs: 60 * 60 * 1000,
    hour: 60 * 60 * 1000,
    hours: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
    day: 24 * 60 * 60 * 1000,
    days: 24 * 60 * 60 * 1000,
    w: 7 * 24 * 60 * 60 * 1000,
    week: 7 * 24 * 60 * 60 * 1000,
    weeks: 7 * 24 * 60 * 60 * 1000,
    y: 365.25 * 24 * 60 * 60 * 1000,
    yr: 365.25 * 24 * 60 * 60 * 1000,
    yrs: 365.25 * 24 * 60 * 60 * 1000,
    year: 365.25 * 24 * 60 * 60 * 1000,
    years: 365.25 * 24 * 60 * 60 * 1000,
};

const DURATION_PATTERN = /^(\d+(?:\.\d+)?)\s*([a-zA-Z]+)$/;

/**
 * Parse a JWT-style duration string (e.g. "7d", "15m", "1h") or positive number (seconds)
 * into whole milliseconds. Rejects ambiguous unitless strings and non-positive values.
 */
export const parseExpiryToMs = (value, configName = "REFRESH_TOKEN_EXPIRY") => {
    let ms;

    if (typeof value === "number") {
        if (!Number.isFinite(value) || value <= 0) {
            throw new Error(`Invalid ${configName}: numeric value must be a positive finite number of seconds`);
        }
        ms = Math.round(value * 1000);
    } else if (typeof value === "string") {
        const trimmed = value.trim();
        if (!trimmed) {
            throw new Error(`Missing ${configName}: expected a duration string such as "7d" or "30d"`);
        }

        const match = DURATION_PATTERN.exec(trimmed);
        if (!match) {
            throw new Error(
                `Invalid ${configName} "${value}": expected a positive duration with explicit unit (e.g. "7d", "12h", "30m", "60s")`
            );
        }

        const amount = Number(match[1]);
        const unit = match[2].toLowerCase();
        const multiplier = DURATION_UNITS_MS[unit];

        if (!Number.isFinite(amount) || amount <= 0 || !multiplier) {
            throw new Error(`Invalid ${configName} "${value}": unsupported duration value or unit`);
        }

        ms = Math.round(amount * multiplier);
    } else {
        throw new Error(`Missing or invalid ${configName}: expected a duration string such as "7d"`);
    }

    // JWT exp claims operate at 1-second resolution; sub-second refresh expiries are unsafe/ambiguous.
    if (!Number.isSafeInteger(ms) || ms < 1000) {
        throw new Error(`Invalid ${configName}: duration must be at least 1 second`);
    }

    return ms;
};

export const getRefreshTokenExpiryMs = (expiry = env.REFRESH_TOKEN_EXPIRY) => {
    return parseExpiryToMs(expiry, "REFRESH_TOKEN_EXPIRY");
};

export const getRefreshTokenExpirySeconds = (expiry = env.REFRESH_TOKEN_EXPIRY) => {
    return Math.floor(getRefreshTokenExpiryMs(expiry) / 1000);
};

const getBaseRefreshCookieOptions = () => ({
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/v1/auth",
});

export const getRefreshCookieOptions = (expiry = env.REFRESH_TOKEN_EXPIRY) => ({
    ...getBaseRefreshCookieOptions(),
    maxAge: getRefreshTokenExpiryMs(expiry),
});

export const getClearRefreshCookieOptions = () => ({
    ...getBaseRefreshCookieOptions(),
});
