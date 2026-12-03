import net from "node:net";
import env from "./env.js";

const MAX_PROXY_HOPS = 10;
const TRUST_PROXY_PRESETS = new Set(["loopback", "linklocal", "uniquelocal"]);

const isValidCidrOrIp = (entry) => {
    if (TRUST_PROXY_PRESETS.has(entry)) {
        return true;
    }

    const slashIndex = entry.indexOf("/");
    if (slashIndex === -1) {
        return net.isIP(entry) !== 0;
    }

    const ipPart = entry.slice(0, slashIndex);
    const prefixPart = entry.slice(slashIndex + 1);
    if (!/^\d+$/.test(prefixPart)) {
        return false;
    }

    const prefix = Number(prefixPart);
    const family = net.isIP(ipPart);
    if (family === 4) {
        return prefix >= 0 && prefix <= 32;
    }
    if (family === 6) {
        return prefix >= 0 && prefix <= 128;
    }

    return false;
};

/**
 * Resolve and validate Express's "trust proxy" setting from TRUST_PROXY.
 *
 * - Local/non-production environments default safely to false (ignore X-Forwarded-For).
 * - Production requires an explicit TRUST_PROXY value so reverse-proxy hops are configured deliberately.
 * - Permissive values ("true", "all", "*") are always rejected to prevent X-Forwarded-For spoofing.
 */
export const resolveTrustProxy = (value = env.TRUST_PROXY, nodeEnv = env.NODE_ENV) => {
    if (value === undefined || value === null || (typeof value === "string" && value.trim() === "")) {
        if (nodeEnv === "production") {
            throw new Error(
                'Missing TRUST_PROXY in production: set TRUST_PROXY to an explicit hop count (e.g. "1" or "2" for Render) or trusted IP/CIDR list; "true" is disallowed'
            );
        }

        return false;
    }

    if (typeof value === "boolean") {
        if (value) {
            throw new Error(
                'Invalid TRUST_PROXY "true": trusting all proxies is disallowed because clients can spoof X-Forwarded-For'
            );
        }

        return false;
    }

    if (typeof value === "number") {
        if (!Number.isInteger(value) || value < 0 || value > MAX_PROXY_HOPS) {
            throw new Error(
                `Invalid TRUST_PROXY "${value}": numeric hop count must be an integer between 0 and ${MAX_PROXY_HOPS}`
            );
        }

        return value === 0 ? false : value;
    }

    if (typeof value !== "string") {
        throw new Error("Invalid TRUST_PROXY: expected a hop count, \"false\", or trusted IP/CIDR list");
    }

    const trimmed = value.trim();
    const lowered = trimmed.toLowerCase();

    if (lowered === "true" || lowered === "all" || lowered === "*") {
        throw new Error(
            `Invalid TRUST_PROXY "${value}": trusting all proxies is disallowed because clients can spoof X-Forwarded-For`
        );
    }

    if (lowered === "false") {
        return false;
    }

    if (/^[+-]?\d+(?:\.\d+)?$/.test(trimmed)) {
        const hops = Number(trimmed);
        if (!Number.isInteger(hops) || hops < 0 || hops > MAX_PROXY_HOPS) {
            throw new Error(
                `Invalid TRUST_PROXY "${value}": numeric hop count must be an integer between 0 and ${MAX_PROXY_HOPS}`
            );
        }

        return hops === 0 ? false : hops;
    }

    const entries = trimmed.split(",").map((part) => part.trim());
    if (entries.some((entry) => entry === "")) {
        throw new Error(`Invalid TRUST_PROXY "${value}": empty entry in proxy list`);
    }

    for (const entry of entries) {
        if (!isValidCidrOrIp(entry)) {
            throw new Error(
                `Invalid TRUST_PROXY entry "${entry}": expected a hop count (0-${MAX_PROXY_HOPS}), "false", preset (loopback, linklocal, uniquelocal), or valid IP/CIDR`
            );
        }
    }

    return entries.length === 1 ? entries[0] : entries;
};
