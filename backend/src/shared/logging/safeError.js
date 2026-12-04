const SENSITIVE_HEADER_KEYS = new Set([
    "authorization",
    "proxy-authorization",
    "cookie",
    "set-cookie",
    "x-api-key",
    "x-auth-token",
]);

const SENSITIVE_KEY_PATTERN = /(authorization|token|secret|password|passwd|api[-_]?key|private[-_]?key|cookie|credential)/i;
const STANDALONE_AUTH_PATTERN = /(?:^|[-_])auth(?:$|[-_])/i;
const CAMEL_AUTH_PATTERN = /(?:^|[-_])auth(?=[A-Z])|(?<=[a-z])Auth(?=[A-Z]|$)/;

const REDACTED = "[REDACTED]";

export const isSensitiveKey = (key) => {
    if (typeof key !== "string" || !key.trim()) {
        return false;
    }

    const trimmed = key.trim();
    return (
        SENSITIVE_KEY_PATTERN.test(trimmed) ||
        STANDALONE_AUTH_PATTERN.test(trimmed) ||
        CAMEL_AUTH_PATTERN.test(trimmed)
    );
};

/**
 * Strips query parameters and hash fragments from a URL or path string.
 */
export const stripQueryString = (rawUrl) => {
    if (typeof rawUrl !== "string" || !rawUrl.trim()) {
        return undefined;
    }

    const trimmed = rawUrl.trim();

    try {
        if (/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(trimmed)) {
            const parsed = new URL(trimmed);
            return parsed.pathname || "/";
        }
    } catch {
        // Fall through to string-based stripping for malformed URLs.
    }

    const withoutHash = trimmed.split("#")[0];
    return withoutHash.split("?")[0] || "/";
};

/**
 * Scrubs Bearer/Basic tokens, credentialed URLs, and sensitive query parameters from text.
 */
export const redactSensitiveText = (text) => {
    if (typeof text !== "string") {
        return undefined;
    }

    return text
        .replace(/\b(Bearer|Basic)\s+[A-Za-z0-9\-._~+/]+=*/gi, `$1 ${REDACTED}`)
        .replace(/([a-zA-Z][a-zA-Z\d+\-.]*:\/\/)([^/@\s:]+):([^/@\s]+)@/g, `$1${REDACTED}:${REDACTED}@`)
        .replace(/([?&])([^=&\s#]+)=([^&\s#]+)/g, (match, prefix, rawKey) => {
            let decodedKey = rawKey;
            try {
                decodedKey = decodeURIComponent(rawKey);
            } catch {
                // Keep rawKey if percent-encoding is malformed.
            }

            if (isSensitiveKey(decodedKey) || isSensitiveKey(rawKey)) {
                return `${prefix}${rawKey}=${REDACTED}`;
            }

            return match;
        });
};

const redactHeaderBag = (headers) => {
    if (!headers || typeof headers !== "object") {
        return;
    }

    // AxiosHeaders exposes .set / .delete / .toJSON in Axios v1+, alongside plain objects.
    const entries = typeof headers.toJSON === "function"
        ? Object.entries(headers.toJSON())
        : Object.entries(headers);

    for (const [key] of entries) {
        if (SENSITIVE_HEADER_KEYS.has(key.toLowerCase()) || isSensitiveKey(key)) {
            if (typeof headers.set === "function") {
                headers.set(key, REDACTED);
            } else {
                headers[key] = REDACTED;
            }
        }
    }
};

const redactConfig = (config) => {
    if (!config || typeof config !== "object") {
        return;
    }

    redactHeaderBag(config.headers);

    if ("auth" in config) {
        delete config.auth;
    }

    if (config.params && typeof config.params === "object") {
        for (const key of Object.keys(config.params)) {
            if (isSensitiveKey(key)) {
                config.params[key] = REDACTED;
            }
        }
    }

    if (typeof config.url === "string") {
        config.url = stripQueryString(config.url);
    }
};

/**
 * Redacts credentials, headers, and raw HTTP request handles on an Axios error in-place
 * before rejecting, preserving safe response metadata and error identity.
 */
export const sanitizeAxiosError = (error) => {
    if (!error || typeof error !== "object") {
        return error;
    }

    if (typeof error.message === "string") {
        error.message = redactSensitiveText(error.message);
    }

    redactConfig(error.config);

    if ("request" in error) {
        delete error.request;
    }

    if (error.response && typeof error.response === "object") {
        redactConfig(error.response.config);
        redactHeaderBag(error.response.headers);

        if ("request" in error.response) {
            delete error.response.request;
        }
    }

    return error;
};

/**
 * Builds an allowlisted diagnostic object from an error without headers, cookies,
 * request configs, bodies, or environment variables.
 */
export const formatSafeError = (error, context = {}) => {
    if (!error || typeof error !== "object") {
        return {
            message: redactSensitiveText(String(error ?? "Unknown error")),
        };
    }

    const method = context?.method ?? error?.config?.method ?? error?.response?.config?.method;
    const rawPath = context?.path ?? error?.config?.url ?? error?.response?.config?.url;
    const status = error?.statusCode ?? error?.status ?? error?.response?.status;

    const safe = {
        name: typeof error.name === "string" ? error.name : undefined,
        message: redactSensitiveText(typeof error.message === "string" ? error.message : "Unknown error"),
        code: typeof error.code === "string" || typeof error.code === "number" ? error.code : undefined,
        status: typeof status === "number" ? status : undefined,
        method: typeof method === "string" && method.trim() ? method.trim().toUpperCase() : undefined,
        path: stripQueryString(rawPath),
        isOperational: typeof error.isOperational === "boolean" ? error.isOperational : undefined,
    };

    return Object.fromEntries(
        Object.entries(safe).filter(([, value]) => value !== undefined)
    );
};

/**
 * Logs only safe diagnostic error metadata to stderr.
 */
export const logSafeError = (label, error, context = {}) => {
    console.error(label, formatSafeError(error, context));
};
