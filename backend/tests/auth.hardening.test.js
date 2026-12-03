import test, { after, before, beforeEach, describe } from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import http from "node:http";
import jwt from "jsonwebtoken";

// Configure deterministic test environment before importing app/env so dotenv never overwrites secrets.
process.env.JWT_ACCESS_SECRET = "test-access-secret-for-hardening-suite";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-for-hardening-suite";
process.env.ACCESS_TOKEN_EXPIRY = "15m";
process.env.REFRESH_TOKEN_EXPIRY = "7d";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.RESEND_API_KEY = "re_test_dummy_key";
process.env.OPENROUTER_API_KEY = "or_test_dummy_key";
process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
process.env.UPSTASH_REDIS_REST_TOKEN = "upstash_test_token";
process.env.REDIS_URL = "redis://127.0.0.1:6379";
process.env.TRUST_PROXY = "";
process.env.NODE_ENV = "test";

const { default: env } = await import("../src/config/env.js");
const { resolveTrustProxy } = await import("../src/config/trustProxy.js");
const { default: app, createApp } = await import("../src/app.js");
const { bullmqConnection } = await import("../src/integrations/redis/bullmq.connection.js");
bullmqConnection.disconnect();
const { User } = await import("../src/modules/users/user.model.js");
const { resend } = await import("../src/integrations/email/resend.js");
const {
    parseExpiryToMs,
    getRefreshTokenExpiryMs,
    getRefreshCookieOptions,
    getClearRefreshCookieOptions,
} = await import("../src/modules/auth/auth.cookies.js");

const usersStore = new Map();
let sentEmails = [];
let nextEmailResponder = async (payload) => ({ data: { id: `email_${sentEmails.length + 1}` }, error: null });

const originalUserMethods = {
    findOne: User.findOne,
    findById: User.findById,
    create: User.create,
    findByIdAndUpdate: User.findByIdAndUpdate,
};
const originalResendSend = resend.emails.send;

const makeQuery = (resolver) => ({
    select() {
        return this;
    },
    then(resolve, reject) {
        return Promise.resolve().then(resolver).then(resolve, reject);
    },
});

const matchesQuery = (user, query) => {
    for (const [key, expected] of Object.entries(query)) {
        if (expected && typeof expected === "object" && "$gt" in expected) {
            const actualVal = user[key] instanceof Date ? user[key].getTime() : Number(user[key]);
            if (!Number.isFinite(actualVal) || !(actualVal > expected.$gt)) {
                return false;
            }
        } else if (user[key] !== expected) {
            return false;
        }
    }
    return true;
};

const applyMongoUpdate = (target, update) => {
    for (const [key, value] of Object.entries(update)) {
        if (key === "$set" && value && typeof value === "object") {
            Object.assign(target, value);
        } else if (key === "$unset" && value && typeof value === "object") {
            for (const unsetKey of Object.keys(value)) {
                delete target[unsetKey];
            }
        } else {
            target[key] = value;
        }
    }
    return target;
};

let server;
let baseUrl;
let ipCounter = 1;

const nextIp = () => `198.51.100.${ipCounter++}`;

const requestJson = async (path, { method = "POST", body, headers = {}, ip = nextIp() } = {}) => {
    const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
            "Content-Type": "application/json",
            Connection: "close",
            "X-Forwarded-For": ip,
            ...headers,
        },
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    const data = await response.json();
    const setCookies = response.headers.getSetCookie();
    return { status: response.status, data, headers: response.headers, setCookies };
};

const parseCookieHeader = (setCookies, cookieName) => {
    const raw = setCookies.find((header) => header.startsWith(`${cookieName}=`));
    if (!raw) return null;

    const parts = raw.split(";").map((part) => part.trim());
    const [nameValue, ...attrParts] = parts;
    const value = nameValue.slice(cookieName.length + 1);
    const attrs = {};

    for (const attr of attrParts) {
        const eqIdx = attr.indexOf("=");
        if (eqIdx === -1) {
            attrs[attr.toLowerCase()] = true;
        } else {
            attrs[attr.slice(0, eqIdx).toLowerCase()] = attr.slice(eqIdx + 1);
        }
    }

    return { raw, value, attrs };
};

const extractTokenFromEmailHtml = (html, pathSegment) => {
    const regex = new RegExp(`${pathSegment}/([a-f0-9]+)`, "i");
    const match = regex.exec(html);
    return match ? match[1] : null;
};

before(async () => {
    User.findOne = (query) =>
        makeQuery(() => {
            for (const user of usersStore.values()) {
                if (matchesQuery(user, query)) {
                    return user;
                }
            }
            return null;
        });

    User.findById = (id) =>
        makeQuery(() => usersStore.get(String(id)) || null);

    User.create = async (userData) => {
        const id = crypto.randomUUID().replace(/-/g, "").slice(0, 24);
        const doc = {
            _id: id,
            role: "user",
            isEmailVerified: false,
            ...userData,
            email: userData.email.trim().toLowerCase(),
        };
        usersStore.set(id, doc);
        return doc;
    };

    User.findByIdAndUpdate = async (id, update) => {
        const user = usersStore.get(String(id));
        if (!user) return null;
        return applyMongoUpdate(user, update);
    };

    resend.emails.send = async (payload) => {
        sentEmails.push(payload);
        return nextEmailResponder(payload);
    };

    server = http.createServer(createApp({ trustProxy: resolveTrustProxy("1") }));
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const address = server.address();
    baseUrl = `http://127.0.0.1:${address.port}`;
});

const withServer = async (expressApp, fn) => {
    const tempServer = http.createServer(expressApp);
    await new Promise((resolve) => tempServer.listen(0, "127.0.0.1", resolve));
    const { port } = tempServer.address();
    try {
        await fn(`http://127.0.0.1:${port}`);
    } finally {
        tempServer.closeAllConnections?.();
        await new Promise((resolve) => tempServer.close(resolve));
    }
};

beforeEach(() => {
    usersStore.clear();
    sentEmails = [];
    nextEmailResponder = async () => ({ data: { id: `email_${sentEmails.length}` }, error: null });
    env.REFRESH_TOKEN_EXPIRY = "7d";
    env.NODE_ENV = "test";
});

after(async () => {
    User.findOne = originalUserMethods.findOne;
    User.findById = originalUserMethods.findById;
    User.create = originalUserMethods.create;
    User.findByIdAndUpdate = originalUserMethods.findByIdAndUpdate;
    resend.emails.send = originalResendSend;

    if (server) {
        server.closeAllConnections?.();
        await new Promise((resolve) => server.close(resolve));
    }
    bullmqConnection.disconnect();
});

describe("1. Resend Verification Email Flow", () => {
    test("rejects missing or invalid email with 400 validation error", async () => {
        const missing = await requestJson("/api/v1/auth/resend-verification", { body: {} });
        assert.equal(missing.status, 400);
        assert.equal(missing.data.success, false);
        assert.equal(missing.data.message, "Validation failed");

        const invalid = await requestJson("/api/v1/auth/resend-verification", {
            body: { email: "not-an-email" },
        });
        assert.equal(invalid.status, 400);
        assert.equal(invalid.data.success, false);
        assert.equal(sentEmails.length, 0);
    });

    test("returns identical generic 200 responses for unknown, verified, and unverified emails", async () => {
        const unknownRes = await requestJson("/api/v1/auth/resend-verification", {
            body: { email: "nobody@example.com" },
        });
        assert.equal(unknownRes.status, 200);
        assert.equal(unknownRes.data.success, true);
        assert.equal(sentEmails.length, 0);

        await User.create({
            name: "Verified User",
            email: "verified@example.com",
            password: "hashed-password",
            isEmailVerified: true,
        });

        const verifiedRes = await requestJson("/api/v1/auth/resend-verification", {
            body: { email: "verified@example.com" },
        });
        assert.equal(verifiedRes.status, 200);
        assert.equal(verifiedRes.data.success, true);
        assert.equal(verifiedRes.data.message, unknownRes.data.message);
        assert.equal(sentEmails.length, 0);

        await requestJson("/api/v1/auth/register", {
            body: { name: "Pending User", email: "pending@example.com", password: "Password123!" },
        });
        assert.equal(sentEmails.length, 1);

        const unverifiedRes = await requestJson("/api/v1/auth/resend-verification", {
            body: { email: "  PENDING@Example.COM  " },
        });
        assert.equal(unverifiedRes.status, 200);
        assert.equal(unverifiedRes.data.success, true);
        assert.equal(unverifiedRes.data.message, unknownRes.data.message);
        assert.equal(sentEmails.length, 2);
        assert.equal(sentEmails[1].to, "pending@example.com");
    });

    test("invalidates prior verification token, stores hashed 24h token, and verifies with new token", async () => {
        await requestJson("/api/v1/auth/register", {
            body: { name: "Alice", email: "alice@example.com", password: "Password123!" },
        });
        const firstToken = extractTokenFromEmailHtml(sentEmails[0].html, "verify-email");
        assert.ok(firstToken && /^[a-f0-9]{64}$/.test(firstToken));

        const resendRes = await requestJson("/api/v1/auth/resend-verification", {
            body: { email: "alice@example.com" },
        });
        assert.equal(resendRes.status, 200);
        assert.equal("data" in resendRes.data, false);

        const secondToken = extractTokenFromEmailHtml(sentEmails[1].html, "verify-email");
        assert.ok(secondToken && /^[a-f0-9]{64}$/.test(secondToken));
        assert.notEqual(secondToken, firstToken);

        const storedUser = [...usersStore.values()][0];
        const expectedHash = crypto.createHash("sha256").update(secondToken).digest("hex");
        assert.equal(storedUser.emailVerificationToken, expectedHash);
        assert.notEqual(storedUser.emailVerificationToken, secondToken);
        const ttlDelta = storedUser.emailVerificationExpires - Date.now();
        assert.ok(ttlDelta > 23 * 60 * 60 * 1000 && ttlDelta <= 24 * 60 * 60 * 1000 + 1000);

        const oldVerify = await requestJson("/api/v1/auth/verify-email", {
            body: { verificationToken: firstToken },
        });
        assert.equal(oldVerify.status, 400);

        const newVerify = await requestJson("/api/v1/auth/verify-email", {
            body: { verificationToken: secondToken },
        });
        assert.equal(newVerify.status, 200);
        assert.equal(storedUser.isEmailVerified, true);
        assert.equal(storedUser.emailVerificationToken, null);
    });

    test("handles Resend failure cleanly without corrupting account or blocking later retry", async () => {
        await requestJson("/api/v1/auth/register", {
            body: { name: "Bob", email: "bob@example.com", password: "Password123!" },
        });
        const initialToken = extractTokenFromEmailHtml(sentEmails[0].html, "verify-email");
        const storedUser = [...usersStore.values()][0];
        const initialHash = storedUser.emailVerificationToken;

        nextEmailResponder = async () => ({
            data: null,
            error: { message: "Resend temporary outage", statusCode: 503 },
        });

        const failedResend = await requestJson("/api/v1/auth/resend-verification", {
            body: { email: "bob@example.com" },
        });
        assert.equal(failedResend.status, 502);
        assert.equal(failedResend.data.success, false);
        assert.equal(storedUser.isEmailVerified, false);
        assert.equal(storedUser.emailVerificationToken, initialHash);

        // Retry after Resend recovers succeeds cleanly.
        nextEmailResponder = async () => ({ data: { id: "recovered_1" }, error: null });
        const retryResend = await requestJson("/api/v1/auth/resend-verification", {
            body: { email: "bob@example.com" },
        });
        assert.equal(retryResend.status, 200);
        const recoveredToken = extractTokenFromEmailHtml(sentEmails[2].html, "verify-email");
        assert.notEqual(recoveredToken, initialToken);

        const verifyRes = await requestJson("/api/v1/auth/verify-email", {
            body: { verificationToken: recoveredToken },
        });
        assert.equal(verifyRes.status, 200);
    });
});

describe("2. Session Invalidation on Password Reset", () => {
    test("password reset revokes stored refresh token, clears cookie, and rejects subsequent refresh", async () => {
        await requestJson("/api/v1/auth/register", {
            body: { name: "Carol", email: "carol@example.com", password: "OldPassword123!" },
        });
        const verificationToken = extractTokenFromEmailHtml(sentEmails[0].html, "verify-email");
        await requestJson("/api/v1/auth/verify-email", { body: { verificationToken } });

        const loginRes = await requestJson("/api/v1/auth/login", {
            body: { email: "carol@example.com", password: "OldPassword123!" },
        });
        assert.equal(loginRes.status, 200);

        const refreshCookieBefore = parseCookieHeader(loginRes.setCookies, "refreshToken");
        assert.ok(refreshCookieBefore?.value);

        // Refresh succeeds before password reset.
        const preResetRefresh = await requestJson("/api/v1/auth/refresh", {
            headers: { Cookie: `refreshToken=${refreshCookieBefore.value}` },
        });
        assert.equal(preResetRefresh.status, 200);
        const rotatedCookie = parseCookieHeader(preResetRefresh.setCookies, "refreshToken");
        assert.ok(rotatedCookie?.value);

        // Trigger password reset.
        await requestJson("/api/v1/auth/forgot-password", {
            body: { email: "carol@example.com" },
        });
        const resetToken = extractTokenFromEmailHtml(sentEmails[1].html, "reset-password");
        assert.ok(resetToken);

        const resetRes = await requestJson("/api/v1/auth/reset-password", {
            body: { resetToken, newPassword: "NewPassword456!" },
        });
        assert.equal(resetRes.status, 200);
        assert.equal(resetRes.data.success, true);
        assert.equal(resetRes.data.message, "Password reset successfully");

        // Cookie cleared with matching attributes and no persistent maxAge.
        const clearedCookie = parseCookieHeader(resetRes.setCookies, "refreshToken");
        assert.ok(clearedCookie);
        assert.equal(clearedCookie.value, "");
        assert.equal(clearedCookie.attrs.httponly, true);
        assert.equal(clearedCookie.attrs.path, "/api/v1/auth");
        assert.equal(clearedCookie.attrs.samesite, "Lax");
        assert.equal(clearedCookie.attrs["max-age"], undefined);

        // DB state revoked refreshToken & cleared reset fields.
        const storedUser = [...usersStore.values()][0];
        assert.equal(storedUser.refreshToken, undefined);
        assert.equal(storedUser.passwordResetToken, null);
        assert.equal(storedUser.passwordResetExpires, null);

        // Previously issued refresh token is now rejected.
        const postResetRefresh = await requestJson("/api/v1/auth/refresh", {
            headers: { Cookie: `refreshToken=${rotatedCookie.value}` },
        });
        assert.equal(postResetRefresh.status, 401);
        assert.equal(postResetRefresh.data.success, false);

        // Old password fails; new password logs in cleanly.
        const oldLogin = await requestJson("/api/v1/auth/login", {
            body: { email: "carol@example.com", password: "OldPassword123!" },
        });
        assert.equal(oldLogin.status, 401);

        const newLogin = await requestJson("/api/v1/auth/login", {
            body: { email: "carol@example.com", password: "NewPassword456!" },
        });
        assert.equal(newLogin.status, 200);
        assert.ok(newLogin.data.data.accessToken);
    });
});

describe("3. Authentication Rate Limiting", () => {
    test("enforces 429 JSON response per IP and preserves proxy IP separation & non-limited routes", async () => {
        const endpoints = [
            { path: "/api/v1/auth/resend-verification", limit: 3, body: { email: "rate@example.com" } },
            { path: "/api/v1/auth/register", limit: 5, body: { name: "RL", email: "bad", password: "short" } },
            { path: "/api/v1/auth/forgot-password", limit: 5, body: { email: "rate@example.com" } },
            { path: "/api/v1/auth/login", limit: 10, body: { email: "rate@example.com", password: "wrong" } },
            { path: "/api/v1/auth/verify-email", limit: 10, body: { verificationToken: "invalid-token" } },
            { path: "/api/v1/auth/reset-password", limit: 10, body: { resetToken: "invalid", newPassword: "Password123!" } },
        ];

        for (const { path, limit, body } of endpoints) {
            const blockedIp = nextIp();
            for (let i = 0; i < limit; i++) {
                const res = await requestJson(path, { body, ip: blockedIp });
                assert.notEqual(res.status, 429, `${path} should allow request ${i + 1}/${limit}`);
            }

            const throttled = await requestJson(path, { body, ip: blockedIp });
            assert.equal(throttled.status, 429, `${path} should return 429 after ${limit} requests`);
            assert.equal(throttled.data.success, false);
            assert.equal(typeof throttled.data.message, "string");

            // Different client IP via X-Forwarded-For is unaffected (verifies trust proxy = 1).
            const otherIpRes = await requestJson(path, { body, ip: nextIp() });
            assert.notEqual(otherIpRes.status, 429, `${path} should not block a different client IP`);
        }

        // /refresh and /health are not blocked by strict auth rate limiters.
        const refreshIp = nextIp();
        for (let i = 0; i < 12; i++) {
            const refreshRes = await requestJson("/api/v1/auth/refresh", { ip: refreshIp });
            assert.notEqual(refreshRes.status, 429);

            const healthRes = await requestJson("/api/v1/health", { method: "GET", ip: refreshIp });
            assert.equal(healthRes.status, 200);
        }
    });

    test("TRUST_PROXY validation defaults safely in dev, requires explicit value in production, and rejects true", () => {
        assert.equal(app.get("trust proxy"), false);
        assert.equal(resolveTrustProxy(undefined, "development"), false);
        assert.equal(resolveTrustProxy("", "test"), false);
        assert.equal(resolveTrustProxy("false", "production"), false);
        assert.equal(resolveTrustProxy("0", "production"), false);
        assert.equal(resolveTrustProxy("1", "production"), 1);
        assert.equal(resolveTrustProxy("2", "production"), 2);
        assert.equal(resolveTrustProxy("loopback", "production"), "loopback");
        assert.deepEqual(
            resolveTrustProxy("10.0.0.0/8, 172.16.0.0/12", "production"),
            ["10.0.0.0/8", "172.16.0.0/12"]
        );

        assert.throws(() => resolveTrustProxy(undefined, "production"));
        assert.throws(() => resolveTrustProxy("", "production"));

        for (const invalid of ["true", true, "all", "*", "-1", "1.5", "99", "not-an-ip", "10.0.0.1/99"]) {
            assert.throws(() => resolveTrustProxy(invalid, "production"));
        }
    });

    test("spoofed X-Forwarded-For headers cannot bypass rate limits across false, 1-hop, and 2-hop proxy configs", async () => {
        // 1. Default local config (TRUST_PROXY=false): ignores X-Forwarded-For completely and buckets by socket IP.
        await withServer(createApp(), async (localUrl) => {
            for (let i = 0; i < 3; i++) {
                const res = await fetch(`${localUrl}/api/v1/auth/resend-verification`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Connection: "close",
                        "X-Forwarded-For": `198.51.100.${100 + i}`,
                    },
                    body: JSON.stringify({ email: "spoof@example.com" }),
                });
                assert.equal(res.status, 200);
            }

            const blocked = await fetch(`${localUrl}/api/v1/auth/resend-verification`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Connection: "close",
                    "X-Forwarded-For": "198.51.100.199",
                },
                body: JSON.stringify({ email: "spoof@example.com" }),
            });
            assert.equal(blocked.status, 429);
        });

        // 2. 1-hop proxy config: trusts rightmost XFF hop and ignores spoofed leftmost entries.
        const oneHopIp = "198.51.100.240";
        for (let i = 0; i < 3; i++) {
            const res = await requestJson("/api/v1/auth/resend-verification", {
                body: { email: "spoof1hop@example.com" },
                ip: `192.0.2.${10 + i}, ${oneHopIp}`,
            });
            assert.equal(res.status, 200);
        }
        const blockedOneHop = await requestJson("/api/v1/auth/resend-verification", {
            body: { email: "spoof1hop@example.com" },
            ip: `192.0.2.99, ${oneHopIp}`,
        });
        assert.equal(blockedOneHop.status, 429);

        // 3. 2-hop proxy config (e.g. Cloudflare edge + Render router): resolves 2nd hop from right and ignores spoofed leftmost & edge hops.
        await withServer(createApp({ trustProxy: resolveTrustProxy("2") }), async (twoHopUrl) => {
            const realClientA = "203.0.113.50";
            const realClientB = "203.0.113.51";
            const edgeProxy = "172.70.1.10";

            for (let i = 0; i < 3; i++) {
                const res = await fetch(`${twoHopUrl}/api/v1/auth/resend-verification`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Connection: "close",
                        "X-Forwarded-For": `192.0.2.${20 + i}, ${realClientA}, ${edgeProxy}`,
                    },
                    body: JSON.stringify({ email: "spoof2hop@example.com" }),
                });
                assert.equal(res.status, 200);
            }

            const blockedClientA = await fetch(`${twoHopUrl}/api/v1/auth/resend-verification`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Connection: "close",
                    "X-Forwarded-For": `192.0.2.99, ${realClientA}, ${edgeProxy}`,
                },
                body: JSON.stringify({ email: "spoof2hop@example.com" }),
            });
            assert.equal(blockedClientA.status, 429);

            // A different client sharing the same edge proxy retains an independent rate-limit bucket.
            const clientBRes = await fetch(`${twoHopUrl}/api/v1/auth/resend-verification`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Connection: "close",
                    "X-Forwarded-For": `${realClientB}, ${edgeProxy}`,
                },
                body: JSON.stringify({ email: "spoof2hop@example.com" }),
            });
            assert.equal(clientBRes.status, 200);
        });
    });
});

describe("4. Refresh Token & Cookie Expiry Alignment", () => {
    test("validates supported and rejected REFRESH_TOKEN_EXPIRY formats", () => {
        assert.equal(parseExpiryToMs("7d"), 7 * 24 * 60 * 60 * 1000);
        assert.equal(parseExpiryToMs("30d"), 30 * 24 * 60 * 60 * 1000);
        assert.equal(parseExpiryToMs("12h"), 12 * 60 * 60 * 1000);
        assert.equal(parseExpiryToMs("15m"), 15 * 60 * 1000);
        assert.equal(parseExpiryToMs("60s"), 60 * 1000);
        assert.equal(parseExpiryToMs(3600), 3600 * 1000);

        for (const invalid of [undefined, "", "   ", "0d", "-7d", "abc", "3600", "500ms", 0, -5, NaN]) {
            assert.throws(() => parseExpiryToMs(invalid));
        }

        env.REFRESH_TOKEN_EXPIRY = "invalid-unit";
        assert.throws(() => getRefreshTokenExpiryMs());
    });

    test("refresh JWT exp and Set-Cookie Max-Age stay synchronized across login, refresh, logout, and production flags", async () => {
        await User.create({
            name: "Dave",
            email: "dave@example.com",
            password: await (await import("../src/modules/auth/auth.password.js")).hashPassword("Password123!"),
            isEmailVerified: true,
        });

        for (const [expiry, expectedSeconds] of [
            ["7d", 7 * 24 * 60 * 60],
            ["15m", 15 * 60],
        ]) {
            env.REFRESH_TOKEN_EXPIRY = expiry;

            const loginRes = await requestJson("/api/v1/auth/login", {
                body: { email: "dave@example.com", password: "Password123!" },
            });
            assert.equal(loginRes.status, 200);

            const loginCookie = parseCookieHeader(loginRes.setCookies, "refreshToken");
            assert.equal(Number(loginCookie.attrs["max-age"]), expectedSeconds);
            assert.equal(loginCookie.attrs.httponly, true);
            assert.equal(loginCookie.attrs.path, "/api/v1/auth");
            assert.equal(loginCookie.attrs.samesite, "Lax");

            const loginDecoded = jwt.decode(loginCookie.value);
            assert.equal(loginDecoded.exp - loginDecoded.iat, expectedSeconds);

            const refreshRes = await requestJson("/api/v1/auth/refresh", {
                headers: { Cookie: `refreshToken=${loginCookie.value}` },
            });
            assert.equal(refreshRes.status, 200);

            const rotatedCookie = parseCookieHeader(refreshRes.setCookies, "refreshToken");
            assert.equal(Number(rotatedCookie.attrs["max-age"]), expectedSeconds);
            const rotatedDecoded = jwt.decode(rotatedCookie.value);
            assert.equal(rotatedDecoded.exp - rotatedDecoded.iat, expectedSeconds);

            const logoutRes = await requestJson("/api/v1/auth/logout", {
                headers: { Authorization: `Bearer ${refreshRes.data.data.accessToken}` },
            });
            assert.equal(logoutRes.status, 200);
            const logoutCookie = parseCookieHeader(logoutRes.setCookies, "refreshToken");
            assert.equal(logoutCookie.value, "");
            assert.equal(logoutCookie.attrs.path, "/api/v1/auth");
            assert.equal(logoutCookie.attrs.httponly, true);
            assert.equal(logoutCookie.attrs["max-age"], undefined);
        }

        // Production cookie attributes enforce secure flag and clearing omits maxAge.
        env.NODE_ENV = "production";
        const prodSetOpts = getRefreshCookieOptions("15m");
        const prodClearOpts = getClearRefreshCookieOptions();
        assert.equal(prodSetOpts.secure, true);
        assert.equal(prodSetOpts.maxAge, 15 * 60 * 1000);
        assert.equal(prodClearOpts.secure, true);
        assert.equal("maxAge" in prodClearOpts, false);
    });
});
