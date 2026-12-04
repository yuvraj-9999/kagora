import test, { describe } from "node:test";
import assert from "node:assert/strict";
import { AxiosError, AxiosHeaders } from "axios";

process.env.JWT_ACCESS_SECRET = "test-access-secret";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.RESEND_API_KEY = "re_test_dummy_key";
process.env.OPENROUTER_API_KEY = "or_test_dummy_key";
process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
process.env.UPSTASH_REDIS_REST_TOKEN = "upstash_test_token";
process.env.REDIS_URL = "redis://127.0.0.1:6379";
process.env.TMDB_ACCESS_TOKEN = "SUPER_SECRET_TMDB_BEARER_TOKEN_12345";
process.env.NODE_ENV = "test";

const {
    formatSafeError,
    isSensitiveKey,
    logSafeError,
    redactSensitiveText,
    sanitizeAxiosError,
    stripQueryString,
} = await import("../src/shared/logging/safeError.js");
const { default: tmdbClient } = await import("../src/integrations/tmdb/tmdb.client.js");
const { default: errorHandler } = await import("../src/middlewares/error.middleware.js");
const { default: AppError } = await import("../src/shared/errors/AppError.js");

const createMockRes = () => {
    const res = {
        headersSent: false,
        statusCode: 200,
        body: null,
        status(code) {
            this.statusCode = code;
            return this;
        },
        json(payload) {
            this.body = payload;
            return this;
        },
    };
    return res;
};

describe("safeError logging and Axios credential redaction", () => {
    test("stripQueryString and redactSensitiveText strip secrets from URLs and messages", () => {
        assert.equal(
            stripQueryString("https://api.themoviedb.org/3/movie/popular?api_key=secret&page=1#top"),
            "/3/movie/popular"
        );
        assert.equal(
            stripQueryString("/api/movies/search?query=dune&token=secret_tok"),
            "/api/movies/search"
        );

        const scrubbed = redactSensitiveText(
            "Failed GET mongodb+srv://admin:superpass@cluster.mongodb.net/kagora with Bearer tok_abc123 and ?api_key=xyz999"
        );
        assert.equal(scrubbed.includes("superpass"), false);
        assert.equal(scrubbed.includes("tok_abc123"), false);
        assert.equal(scrubbed.includes("xyz999"), false);
        assert.match(scrubbed, /Bearer \[REDACTED\]/);
    });

    test("tmdbClient response error interceptor strips Bearer token, cookies, params, and request handles", async () => {
        let caughtError = null;

        try {
            await tmdbClient.get("/movie/popular?api_key=secret_query_value", {
                headers: {
                    Cookie: "session=secret_cookie_value",
                },
                params: {
                    api_key: "secret_param_value",
                    page: 2,
                },
                adapter: async (config) => {
                    const headers = AxiosHeaders.from(config.headers);
                    const err = new AxiosError(
                        "connect ECONNRESET api.themoviedb.org:443",
                        "ECONNRESET",
                        { ...config, headers },
                        {
                            _header: `GET /3/movie/popular HTTP/1.1\r\nAuthorization: Bearer ${process.env.TMDB_ACCESS_TOKEN}\r\n`,
                        },
                        {
                            status: 502,
                            statusText: "Bad Gateway",
                            headers: { "set-cookie": ["sid=topsecret"] },
                            config: { ...config, headers },
                            data: { status_message: "Upstream reset" },
                        }
                    );
                    err.status = 502;
                    throw err;
                },
            });
        } catch (err) {
            caughtError = err;
        }

        assert.ok(caughtError, "Expected tmdbClient request to reject");
        assert.equal(caughtError.code, "ECONNRESET");
        assert.equal(caughtError.response?.status, 502);
        assert.deepEqual(caughtError.response?.data, { status_message: "Upstream reset" });
        assert.equal(caughtError.request, undefined);
        assert.equal(caughtError.response?.request, undefined);

        const serialized = JSON.stringify(caughtError);
        assert.equal(serialized.includes(process.env.TMDB_ACCESS_TOKEN), false);
        assert.equal(serialized.includes("secret_cookie_value"), false);
        assert.equal(serialized.includes("secret_query_value"), false);
        assert.equal(serialized.includes("secret_param_value"), false);
        assert.equal(serialized.includes("topsecret"), false);
    });

    test("errorHandler logs allowlisted fields only and preserves response contract", () => {
        const logs = [];
        const originalError = console.error;
        console.error = (...args) => logs.push(args);

        try {
            const rawAxiosErr = new AxiosError(
                `Request failed with Bearer ${process.env.TMDB_ACCESS_TOKEN}`,
                "ETIMEDOUT",
                {
                    method: "get",
                    url: "/movie/550?api_key=hidden_api_key",
                    headers: {
                        Authorization: `Bearer ${process.env.TMDB_ACCESS_TOKEN}`,
                        Cookie: "refreshToken=hidden_refresh",
                    },
                },
                {
                    _header: `Authorization: Bearer ${process.env.TMDB_ACCESS_TOKEN}`,
                },
                {
                    status: 504,
                    data: { message: "Gateway Timeout" },
                    config: {
                        headers: {
                            Authorization: `Bearer ${process.env.TMDB_ACCESS_TOKEN}`,
                        },
                    },
                }
            );
            rawAxiosErr.status = 504;

            const req = {
                method: "GET",
                originalUrl: "/api/movies/550?token=hidden_req_token",
            };
            const res = createMockRes();

            errorHandler(rawAxiosErr, req, res, () => {});

            assert.equal(res.statusCode, 500);
            assert.deepEqual(res.body, {
                success: false,
                message: "Internal Server Error",
            });

            assert.equal(logs.length, 1);
            const [label, loggedPayload] = logs[0];
            assert.equal(label, "Request error:");
            assert.equal(loggedPayload.name, "AxiosError");
            assert.equal(loggedPayload.code, "ETIMEDOUT");
            assert.equal(loggedPayload.status, 504);
            assert.equal(loggedPayload.method, "GET");
            assert.equal(loggedPayload.path, "/api/movies/550");
            assert.equal("config" in loggedPayload, false);
            assert.equal("headers" in loggedPayload, false);
            assert.equal("request" in loggedPayload, false);
            assert.equal("response" in loggedPayload, false);

            const serializedLog = JSON.stringify(logs[0]);
            assert.equal(serializedLog.includes(process.env.TMDB_ACCESS_TOKEN), false);
            assert.equal(serializedLog.includes("hidden_api_key"), false);
            assert.equal(serializedLog.includes("hidden_refresh"), false);
            assert.equal(serializedLog.includes("hidden_req_token"), false);
        } finally {
            console.error = originalError;
        }
    });

    test("errorHandler preserves operational AppError status and message", () => {
        const logs = [];
        const originalError = console.error;
        console.error = (...args) => logs.push(args);

        try {
            const req = { method: "POST", originalUrl: "/api/collections/123?secret=nope" };
            const res = createMockRes();
            const appErr = new AppError("Collection not found", 404);

            errorHandler(appErr, req, res, () => {});

            assert.equal(res.statusCode, 404);
            assert.deepEqual(res.body, {
                success: false,
                message: "Collection not found",
            });

            assert.equal(logs.length, 1);
            assert.deepEqual(logs[0][1], {
                name: "AppError",
                message: "Collection not found",
                status: 404,
                method: "POST",
                path: "/api/collections/123",
                isOperational: true,
            });
        } finally {
            console.error = originalError;
        }
    });

    test("sanitizeAxiosError handles non-object inputs and formatSafeError returns safe primitives", () => {
        assert.equal(sanitizeAxiosError(null), null);
        assert.deepEqual(
            formatSafeError("Plain failure with Bearer abc12345"),
            { message: "Plain failure with Bearer [REDACTED]" }
        );

        const logs = [];
        const originalError = console.error;
        console.error = (...args) => logs.push(args);
        try {
            logSafeError("DB:", new Error("mongodb://user:pass@localhost:27017/kagora"));
            const serialized = JSON.stringify(logs[0]);
            assert.equal(serialized.includes("pass"), false);
        } finally {
            console.error = originalError;
        }
    });

    test("redactSensitiveText consistently redacts sensitive query parameters and preserves normal ones", () => {
        const sensitiveKeys = [
            "api_key",
            "apiKey",
            "client_secret",
            "clientSecret",
            "access_token",
            "refreshToken",
            "x-api-key",
            "password",
            "user_passwd",
            "credential",
            "userCredential",
            "auth",
            "userAuth",
        ];
        const safeKeys = ["query", "page", "language", "author", "keyword", "sort_by"];

        for (const key of sensitiveKeys) {
            assert.equal(isSensitiveKey(key), true, `Expected sensitive key match for ${key}`);
        }
        for (const key of safeKeys) {
            assert.equal(isSensitiveKey(key), false, `Did not expect sensitive key match for ${key}`);
        }

        const rawMessage =
            "GET https://api.themoviedb.org/3/search/movie" +
            "?query=dune&page=2&language=en-US&author=villeneuve&keyword=noir" +
            "&api_key=sec_1&apiKey=sec_2&client_secret=sec_3&access_token=sec_4" +
            "&refreshToken=sec_5&x-api-key=sec_6&password=sec_7&userCredential=sec_8&auth=sec_9";

        const redacted = redactSensitiveText(rawMessage);

        for (let i = 1; i <= 9; i += 1) {
            assert.equal(redacted.includes(`sec_${i}`), false, `Expected sec_${i} to be redacted`);
        }

        assert.equal(redacted.includes("query=dune"), true);
        assert.equal(redacted.includes("page=2"), true);
        assert.equal(redacted.includes("language=en-US"), true);
        assert.equal(redacted.includes("author=villeneuve"), true);
        assert.equal(redacted.includes("keyword=noir"), true);
        assert.equal(redacted.includes("api_key=[REDACTED]"), true);
        assert.equal(redacted.includes("apiKey=[REDACTED]"), true);
        assert.equal(redacted.includes("client_secret=[REDACTED]"), true);
        assert.equal(redacted.includes("access_token=[REDACTED]"), true);
        assert.equal(redacted.includes("refreshToken=[REDACTED]"), true);
        assert.equal(redacted.includes("x-api-key=[REDACTED]"), true);
        assert.equal(redacted.includes("password=[REDACTED]"), true);
        assert.equal(redacted.includes("userCredential=[REDACTED]"), true);
        assert.equal(redacted.includes("auth=[REDACTED]"), true);
    });
});
