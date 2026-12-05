import test, { after, before, beforeEach, describe } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import express from "express";
import { AIMessageChunk } from "@langchain/core/messages";

// Deterministic test env prior to importing app/env
process.env.JWT_ACCESS_SECRET = "test-access-secret-for-sensei-ratelimit";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-for-sensei-ratelimit";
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

const { createApp } = await import("../src/app.js");
const { bullmqConnection } = await import("../src/integrations/redis/bullmq.connection.js");
bullmqConnection.disconnect();

const { generateAccessToken } = await import("../src/modules/auth/auth.tokens.js");
const { Conversation } = await import("../src/modules/conversations/conversation.model.js");
const { agent } = await import("../src/ai/agents/agent.js");
const {
    SENSEI_RATE_LIMIT_MESSAGE,
    SENSEI_RATE_LIMIT_WINDOWS,
    createSenseiRateLimiters,
} = await import("../src/ai/ai.rateLimit.js");
const authMiddleware = (await import("../src/modules/auth/auth.middleware.js")).default;

const originalConversationMethods = {
    create: Conversation.create,
    findOne: Conversation.findOne,
    findByIdAndUpdate: Conversation.findByIdAndUpdate,
};
const originalAgentStream = agent.stream;

let server;
let baseUrl;
let agentStreamCallCount = 0;
let conversationSeq = 1;
const conversations = new Map();

const createFakeClockStoreFactory = (getNowMs) => {
    return ({ windowMs, name }) => {
        const hits = new Map();
        return {
            localKeys: false,
            prefix: `test-${name}`,
            async get(key) {
                const entry = hits.get(key);
                if (!entry || entry.resetTime.getTime() <= getNowMs()) {
                    return undefined;
                }
                return {
                    totalHits: entry.totalHits,
                    resetTime: entry.resetTime,
                };
            },
            async increment(key) {
                const now = getNowMs();
                const existing = hits.get(key);
                if (!existing || existing.resetTime.getTime() <= now) {
                    const next = {
                        totalHits: 1,
                        resetTime: new Date(now + windowMs),
                    };
                    hits.set(key, next);
                    return { ...next };
                }
                existing.totalHits += 1;
                return {
                    totalHits: existing.totalHits,
                    resetTime: existing.resetTime,
                };
            },
            async decrement(key) {
                const entry = hits.get(key);
                if (entry && entry.totalHits > 0) {
                    entry.totalHits -= 1;
                }
            },
            async resetKey(key) {
                hits.delete(key);
            },
            async resetAll() {
                hits.clear();
            },
        };
    };
};

before(async () => {
    Conversation.create = async ({ userId, title }) => {
        const id = String(conversationSeq++).padStart(24, "0");
        const doc = {
            _id: id,
            userId: String(userId),
            title,
            summary: "",
            summaryUpToMessageId: null,
            messages: [],
        };
        conversations.set(id, doc);
        return doc;
    };

    Conversation.findOne = async ({ _id, userId }) => {
        const doc = conversations.get(String(_id));
        if (!doc || String(doc.userId) !== String(userId)) {
            return null;
        }
        return doc;
    };

    Conversation.findByIdAndUpdate = async (conversationId, update) => {
        const doc = conversations.get(String(conversationId));
        if (!doc) return null;
        if (update?.$push?.messages) {
            doc.messages.push(update.$push.messages);
        }
        return doc;
    };

    // Simulate multi-step LangGraph tool execution + final streamed model tokens within 1 request.
    agent.stream = async () => {
        agentStreamCallCount += 1;
        async function* generateChunks() {
            yield [new AIMessageChunk("tool-step-1"), { langgraph_node: "tools" }];
            yield [new AIMessageChunk("tool-step-2"), { langgraph_node: "tools" }];
            yield [new AIMessageChunk("Sensei "), { langgraph_node: "model_request" }];
            yield [new AIMessageChunk("reply."), { langgraph_node: "model_request" }];
        }
        return generateChunks();
    };

    const app = createApp({ trustProxy: 1 });
    server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address();
    baseUrl = `http://127.0.0.1:${addr.port}`;
});

after(async () => {
    Conversation.create = originalConversationMethods.create;
    Conversation.findOne = originalConversationMethods.findOne;
    Conversation.findByIdAndUpdate = originalConversationMethods.findByIdAndUpdate;
    agent.stream = originalAgentStream;

    await new Promise((resolve) => server.close(resolve));
});

beforeEach(() => {
    agentStreamCallCount = 0;
    conversations.clear();
});

const sendSenseiRequest = async ({ token, ip = "198.51.100.10", origin = "http://localhost:5173", message = "Recommend a noir film." } = {}) => {
    const headers = {
        "Content-Type": "application/json",
        Connection: "close",
        "X-Forwarded-For": ip,
        Origin: origin,
    };
    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${baseUrl}/api/v1/ai`, {
        method: "POST",
        headers,
        body: JSON.stringify({ message }),
    });

    const text = await response.text();
    let json = null;
    try {
        json = JSON.parse(text);
    } catch {
        // SSE or non-JSON body
    }

    return {
        status: response.status,
        headers: response.headers,
        text,
        json,
    };
};

describe("Sensei AI Production Rate Limiting", () => {
    test("rejects unauthenticated requests before reaching rate limiter or AI processing", async () => {
        const resNoAuth = await sendSenseiRequest({ ip: "198.51.100.20" });
        assert.equal(resNoAuth.status, 401);
        assert.equal(resNoAuth.json?.success, false);
        assert.equal(resNoAuth.headers.get("ratelimit-limit"), null);

        const resBadAuth = await sendSenseiRequest({
            token: "invalid.jwt.token",
            ip: "198.51.100.20",
        });
        assert.equal(resBadAuth.status, 401);
        assert.equal(agentStreamCallCount, 0);
    });

    test("allows 5 requests per minute (counting multi-tool requests as 1 each), blocks 6th with 429 + headers, and isolates per user", async () => {
        const userAToken = generateAccessToken("64a000000000000000000001");
        const userBToken = generateAccessToken("64a000000000000000000002");
        const sharedIp = "198.51.100.55";

        // 5 requests within 1 minute succeed even though each request simulates multiple internal tool steps
        for (let i = 1; i <= 5; i += 1) {
            const res = await sendSenseiRequest({
                token: userAToken,
                ip: sharedIp,
                message: `Prompt ${i}`,
            });
            assert.equal(res.status, 200, `Request ${i} should succeed`);
            assert.match(res.headers.get("content-type") || "", /text\/event-stream/i);
            assert.match(res.text, /event: token/);
            assert.match(res.text, /event: done/);
        }
        assert.equal(agentStreamCallCount, 5);

        // 6th request within 1 minute from User A is rejected with 429 before AI execution
        const blocked = await sendSenseiRequest({
            token: userAToken,
            ip: sharedIp,
            message: "Prompt 6",
        });
        assert.equal(blocked.status, 429);
        assert.deepEqual(blocked.json, {
            success: false,
            message: SENSEI_RATE_LIMIT_MESSAGE,
        });

        const retryAfter = Number(blocked.headers.get("retry-after"));
        assert.ok(Number.isInteger(retryAfter) && retryAfter > 0 && retryAfter <= 60);
        assert.equal(blocked.headers.get("ratelimit-limit"), "5");
        assert.equal(blocked.headers.get("ratelimit-remaining"), "0");
        assert.ok(blocked.headers.get("ratelimit-reset"));
        assert.match(
            blocked.headers.get("access-control-expose-headers") || "",
            /Retry-After/i
        );
        assert.equal(agentStreamCallCount, 5, "Rejected 429 request must not invoke AI processing");

        // User B sharing the exact same IP has an independent rate-limit counter
        const userBRes = await sendSenseiRequest({
            token: userBToken,
            ip: sharedIp,
            message: "User B prompt",
        });
        assert.equal(userBRes.status, 200);
        assert.equal(agentStreamCallCount, 6);
    });

    test("enforces the 10-minute (20 requests) and 1-hour (60 requests) windows independently", async () => {
        let fakeNow = Date.now();
        let handlerCalls = 0;

        const miniApp = express();
        const limiters = createSenseiRateLimiters({
            windows: SENSEI_RATE_LIMIT_WINDOWS,
            createStore: createFakeClockStoreFactory(() => fakeNow),
        });
        miniApp.post("/ai", authMiddleware, ...limiters, (req, res) => {
            handlerCalls += 1;
            res.status(200).json({ success: true });
        });

        const miniServer = http.createServer(miniApp);
        await new Promise((resolve) => miniServer.listen(0, "127.0.0.1", resolve));
        const port = miniServer.address().port;
        const miniUrl = `http://127.0.0.1:${port}/ai`;

        try {
            const token10m = generateAccessToken("64a000000000000000000010");
            const hitMini = (token) =>
                fetch(miniUrl, {
                    method: "POST",
                    headers: {
                        Authorization: `Bearer ${token}`,
                        Connection: "close",
                    },
                });

            // Make 20 requests spaced across four 1-minute windows (5 per minute -> never triggers 1m limit)
            for (let batch = 0; batch < 4; batch += 1) {
                for (let j = 0; j < 5; j += 1) {
                    const res = await hitMini(token10m);
                    assert.equal(res.status, 200);
                }
                fakeNow += 61_000;
            }
            assert.equal(handlerCalls, 20);

            // 21st request within the 10-minute window must be blocked by the 10m limiter
            const blocked10m = await hitMini(token10m);
            assert.equal(blocked10m.status, 429);
            assert.equal(blocked10m.headers.get("ratelimit-limit"), "20");
            const retryAfter10m = Number(blocked10m.headers.get("retry-after"));
            assert.ok(retryAfter10m > 60 && retryAfter10m <= 600);
            const body10m = await blocked10m.json();
            assert.equal(body10m.success, false);
            assert.equal(body10m.message, SENSEI_RATE_LIMIT_MESSAGE);
            assert.equal(handlerCalls, 20);

            // Separate user tests the 1-hour (60 requests) limit across three 10-minute windows
            fakeNow = Date.now();
            const token1h = generateAccessToken("64a000000000000000000060");
            handlerCalls = 0;

            for (let tenMinBlock = 0; tenMinBlock < 3; tenMinBlock += 1) {
                for (let minBlock = 0; minBlock < 4; minBlock += 1) {
                    for (let j = 0; j < 5; j += 1) {
                        const res = await hitMini(token1h);
                        assert.equal(res.status, 200);
                    }
                    fakeNow += 61_000;
                }
                // Advance past the 10-minute window while staying inside the 1-hour window
                fakeNow += 11 * 60 * 1000;
            }
            assert.equal(handlerCalls, 60);

            // 61st request within the hour must be blocked by the 1-hour limiter
            const blocked1h = await hitMini(token1h);
            assert.equal(blocked1h.status, 429);
            assert.equal(blocked1h.headers.get("ratelimit-limit"), "60");
            const retryAfter1h = Number(blocked1h.headers.get("retry-after"));
            assert.ok(retryAfter1h > 600 && retryAfter1h <= 3600);
            const body1h = await blocked1h.json();
            assert.equal(body1h.success, false);
            assert.equal(body1h.message, SENSEI_RATE_LIMIT_MESSAGE);
            assert.equal(handlerCalls, 60);
        } finally {
            await new Promise((resolve) => miniServer.close(resolve));
        }
    });
});
