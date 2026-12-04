import test, { after, beforeEach, describe } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

process.env.JWT_ACCESS_SECRET = "test-access-secret-for-eligibility";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-for-eligibility";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.RESEND_API_KEY = "re_test_dummy_key";
process.env.OPENROUTER_API_KEY = "or_test_dummy_key";
process.env.UPSTASH_REDIS_REST_URL = "https://example.upstash.io";
process.env.UPSTASH_REDIS_REST_TOKEN = "upstash_test_token";
process.env.REDIS_URL = "redis://127.0.0.1:6379";
process.env.TMDB_ACCESS_TOKEN = "tmdb_test_token";
process.env.TRUST_PROXY = "";
process.env.NODE_ENV = "test";

const {
    ELIGIBILITY_REASONS,
    evaluateMovieReleaseEligibility,
    extractEarliestQualifyingReleaseDate,
    getCurrentKolkataDate,
    parseValidCalendarDate,
} = await import("../src/modules/reviews/review.eligibility.js");
const { getOrSetCache } = await import("../src/shared/cache/cache.js");
const { movieDetailsKey } = await import("../src/integrations/redis/redis.keys.js");
const { redis } = await import("../src/integrations/redis/redis.client.js");
const { tmdbClient } = await import("../src/integrations/tmdb/index.js");
const { Review } = await import("../src/modules/reviews/review.model.js");
const { Movie } = await import("../src/modules/movies/movie.model.js");
const { getMovieReviewsAITool } = await import("../src/ai/tools/review.tools.js");
const { createApp } = await import("../src/app.js");
const { bullmqConnection } = await import("../src/integrations/redis/bullmq.connection.js");
bullmqConnection.disconnect();

const startTestServer = async (app) => {
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address();
    return {
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () =>
            new Promise((resolve, reject) =>
                server.close((err) => (err ? reject(err) : resolve()))
            ),
    };
};

describe("Release-based review eligibility", () => {
    describe("review.eligibility utility rules & Asia/Kolkata boundary", () => {
        // 2026-12-04T12:00:00.000Z is 2026-12-04 17:30:00 in Asia/Kolkata.
        const fixedNow = new Date("2026-12-04T12:00:00.000Z");

        test("1. past theatrical release date is eligible", () => {
            const result = evaluateMovieReleaseEligibility(
                {
                    status: "Released",
                    releaseDates: [
                        {
                            iso_3166_1: "US",
                            release_dates: [{ type: 3, release_date: "2026-11-20T00:00:00.000Z" }],
                        },
                    ],
                },
                fixedNow
            );

            assert.deepEqual(result, {
                eligible: true,
                reason: ELIGIBILITY_REASONS.ELIGIBLE,
                releaseDate: "2026-11-20",
            });
        });

        test("2. release date equal to today in Asia/Kolkata is eligible without 1-day delay", () => {
            // 2026-12-04T18:29:59.000Z -> 2026-12-04 23:59:59 IST
            const beforeKolkataMidnight = new Date("2026-12-04T18:29:59.000Z");
            assert.equal(getCurrentKolkataDate(beforeKolkataMidnight), "2026-12-04");

            // 2026-12-04T18:30:00.000Z -> 2026-12-05 00:00:00 IST
            const atKolkataMidnight = new Date("2026-12-04T18:30:00.000Z");
            assert.equal(getCurrentKolkataDate(atKolkataMidnight), "2026-12-05");

            const movieOnDec05 = {
                status: "Released",
                releaseDates: [
                    {
                        iso_3166_1: "IN",
                        release_dates: [{ type: 3, release_date: "2026-12-05T00:00:00.000Z" }],
                    },
                ],
            };

            const justBefore = evaluateMovieReleaseEligibility(movieOnDec05, beforeKolkataMidnight);
            assert.equal(justBefore.eligible, false);
            assert.equal(justBefore.reason, ELIGIBILITY_REASONS.UPCOMING);

            const justReleased = evaluateMovieReleaseEligibility(movieOnDec05, atKolkataMidnight);
            assert.equal(justReleased.eligible, true);
            assert.equal(justReleased.reason, ELIGIBILITY_REASONS.ELIGIBLE);
            assert.equal(justReleased.releaseDate, "2026-12-05");
        });

        test("3. future release date is ineligible with UPCOMING reason", () => {
            const result = evaluateMovieReleaseEligibility(
                {
                    status: "Planned",
                    releaseDates: [
                        {
                            iso_3166_1: "IN",
                            release_dates: [{ type: 3, release_date: "2026-12-18T00:00:00.000Z" }],
                        },
                    ],
                },
                fixedNow
            );

            assert.deepEqual(result, {
                eligible: false,
                reason: ELIGIBILITY_REASONS.UPCOMING,
                releaseDate: "2026-12-18",
            });
        });

        test("4. festival-only release date (type 1) is ineligible", () => {
            const result = evaluateMovieReleaseEligibility(
                {
                    status: "Released",
                    releaseDates: [
                        {
                            iso_3166_1: "FR",
                            release_dates: [{ type: 1, release_date: "2026-05-15T00:00:00.000Z" }],
                        },
                    ],
                },
                fixedNow
            );

            assert.deepEqual(result, {
                eligible: false,
                reason: ELIGIBILITY_REASONS.RELEASE_DATE_UNAVAILABLE,
                releaseDate: null,
            });
        });

        test("5. festival premiere followed by future theatrical release stays ineligible until theatrical release", () => {
            const result = evaluateMovieReleaseEligibility(
                {
                    status: "Post Production",
                    releaseDates: [
                        {
                            iso_3166_1: "CA",
                            release_dates: [{ type: 1, release_date: "2026-09-10T00:00:00.000Z" }],
                        },
                        {
                            iso_3166_1: "US",
                            release_dates: [{ type: 3, release_date: "2026-12-25T00:00:00.000Z" }],
                        },
                    ],
                },
                fixedNow
            );

            assert.deepEqual(result, {
                eligible: false,
                reason: ELIGIBILITY_REASONS.UPCOMING,
                releaseDate: "2026-12-25",
            });
        });

        test("6. festival premiere followed by past digital release (type 4) is eligible", () => {
            const result = evaluateMovieReleaseEligibility(
                {
                    status: "Released",
                    releaseDates: [
                        {
                            iso_3166_1: "US",
                            release_dates: [
                                { type: 1, release_date: "2026-01-20T00:00:00.000Z" },
                                { type: 4, release_date: "2026-10-01T00:00:00.000Z" },
                            ],
                        },
                    ],
                },
                fixedNow
            );

            assert.deepEqual(result, {
                eligible: true,
                reason: ELIGIBILITY_REASONS.ELIGIBLE,
                releaseDate: "2026-10-01",
            });
        });

        test("7. selects earliest qualifying release across countries and qualifying types 2-6", () => {
            const earliest = extractEarliestQualifyingReleaseDate({
                releaseDates: [
                    { iso_3166_1: "FR", release_dates: [{ type: 1, release_date: "2025-05-01T00:00:00.000Z" }] },
                    { iso_3166_1: "IN", release_dates: [{ type: 3, release_date: "2026-03-20T00:00:00.000Z" }] },
                    { iso_3166_1: "JP", release_dates: [{ type: 2, release_date: "2026-02-14T00:00:00.000Z" }] },
                    { iso_3166_1: "GB", release_dates: [{ type: 5, release_date: "2026-06-01T00:00:00.000Z" }] },
                    { iso_3166_1: "DE", release_dates: [{ type: 6, release_date: "2026-07-10T00:00:00.000Z" }] },
                ],
            });

            assert.equal(earliest, "2026-02-14");
        });

        test("8. missing release_dates fails closed even if status is Released", () => {
            const missing = evaluateMovieReleaseEligibility(
                { status: "Released", releaseDate: "2020-01-01" },
                fixedNow
            );
            assert.deepEqual(missing, {
                eligible: false,
                reason: ELIGIBILITY_REASONS.RELEASE_DATE_UNAVAILABLE,
                releaseDate: null,
            });

            const emptyCountries = evaluateMovieReleaseEligibility(
                { status: "Released", releaseDates: [] },
                fixedNow
            );
            assert.equal(emptyCountries.eligible, false);
        });

        test("9. invalid, partial, or non-existent calendar dates fail closed", () => {
            assert.equal(parseValidCalendarDate("2026-02-30"), null);
            assert.equal(parseValidCalendarDate("2025-02-29"), null); // not a leap year
            assert.equal(parseValidCalendarDate("2024-02-29"), "2024-02-29"); // leap year
            assert.equal(parseValidCalendarDate("2026-13-01"), null);
            assert.equal(parseValidCalendarDate("2026"), null);
            assert.equal(parseValidCalendarDate(""), null);
            assert.equal(parseValidCalendarDate(null), null);

            const invalidMovie = evaluateMovieReleaseEligibility(
                {
                    status: "Released",
                    releaseDates: [
                        {
                            iso_3166_1: "US",
                            release_dates: [
                                { type: 3, release_date: "2026-02-30T00:00:00.000Z" },
                                { type: 4, release_date: "not-a-date" },
                            ],
                        },
                    ],
                },
                fixedNow
            );
            assert.deepEqual(invalidMovie, {
                eligible: false,
                reason: ELIGIBILITY_REASONS.RELEASE_DATE_UNAVAILABLE,
                releaseDate: null,
            });
        });

        test("10. cancelled movie with past release date is ineligible", () => {
            const result = evaluateMovieReleaseEligibility(
                {
                    status: "Canceled",
                    releaseDates: [
                        {
                            iso_3166_1: "US",
                            release_dates: [{ type: 3, release_date: "2024-08-10T00:00:00.000Z" }],
                        },
                    ],
                },
                fixedNow
            );

            assert.deepEqual(result, {
                eligible: false,
                reason: ELIGIBILITY_REASONS.CANCELLED,
                releaseDate: null,
            });
        });

        test("11. missing or non-Released status with valid past qualifying release date is eligible", () => {
            const unknownStatus = evaluateMovieReleaseEligibility(
                {
                    status: "Post Production",
                    releaseDates: [
                        {
                            iso_3166_1: "US",
                            release_dates: [{ type: 2, release_date: "2026-11-01T00:00:00.000Z" }],
                        },
                    ],
                },
                fixedNow
            );
            assert.equal(unknownStatus.eligible, true);
            assert.equal(unknownStatus.reason, ELIGIBILITY_REASONS.ELIGIBLE);

            const missingStatus = evaluateMovieReleaseEligibility(
                {
                    status: null,
                    releaseDates: [
                        {
                            iso_3166_1: "US",
                            release_dates: [{ type: 3, release_date: "2026-11-01T00:00:00.000Z" }],
                        },
                    ],
                },
                fixedNow
            );
            assert.equal(missingStatus.eligible, true);
        });
    });

    describe("Redis cache fail-open & versioned key", () => {
        const origGet = redis.get;
        const origSet = redis.set;

        after(() => {
            redis.get = origGet;
            redis.set = origSet;
        });

        test("movieDetailsKey is versioned to avoid stale pre-release_dates entries and Redis failures fall back cleanly", async () => {
            assert.equal(movieDetailsKey(550), "tmdb:movie:details:v2:550");

            redis.get = async () => {
                throw new Error("Redis connection refused");
            };
            redis.set = async () => {
                throw new Error("Redis write timeout");
            };

            const originalConsoleError = console.error;
            console.error = () => {};
            try {
                let fetched = false;
                const data = await getOrSetCache("test:key", async () => {
                    fetched = true;
                    return { ok: true };
                }, 60);
                assert.equal(fetched, true);
                assert.deepEqual(data, { ok: true });
            } finally {
                console.error = originalConsoleError;
            }
        });
    });

    describe("Backend HTTP endpoints enforcement & AI tool compatibility", () => {
        const userId = new mongoose.Types.ObjectId().toString();
        const signToken = (id) =>
            jwt.sign({ userId: id }, process.env.JWT_ACCESS_SECRET, { expiresIn: "15m" });

        let movieStateByTmdbId = {};
        let reviewStore = [];
        let movieStore = [];

        const originals = {
            redisGet: redis.get,
            redisSet: redis.set,
            tmdbGet: tmdbClient.get,
            movieFindOne: Movie.findOne,
            movieFindById: Movie.findById,
            movieCreate: Movie.create,
            movieFindByIdAndUpdate: Movie.findByIdAndUpdate,
            reviewFindOne: Review.findOne,
            reviewCreate: Review.create,
            reviewFind: Review.find,
            reviewAggregate: Review.aggregate,
            reviewFindById: Review.findById,
            reviewFindByIdAndUpdate: Review.findByIdAndUpdate,
            reviewFindByIdAndDelete: Review.findByIdAndDelete,
        };

        const buildTmdbPayload = (tmdbId, { status, releaseDates }) => ({
            id: tmdbId,
            title: `Movie ${tmdbId}`,
            original_title: `Movie ${tmdbId}`,
            overview: "Overview",
            release_date: "2026-12-30",
            vote_average: 7.5,
            poster_path: null,
            backdrop_path: null,
            original_language: "en",
            tagline: "",
            runtime: 120,
            status,
            homepage: "",
            imdb_id: "tt0000001",
            credits: { crew: [], cast: [] },
            release_dates: { results: releaseDates },
        });

        beforeEach(() => {
            reviewStore = [];
            movieStore = [];
            movieStateByTmdbId = {
                1001: buildTmdbPayload(1001, {
                    status: "Released",
                    releaseDates: [
                        {
                            iso_3166_1: "US",
                            release_dates: [{ type: 3, release_date: "2020-05-01T00:00:00.000Z" }],
                        },
                    ],
                }),
                1002: buildTmdbPayload(1002, {
                    status: "Planned",
                    releaseDates: [
                        {
                            iso_3166_1: "IN",
                            release_dates: [{ type: 3, release_date: "2099-12-25T00:00:00.000Z" }],
                        },
                    ],
                }),
                1003: buildTmdbPayload(1003, {
                    status: "Canceled",
                    releaseDates: [
                        {
                            iso_3166_1: "US",
                            release_dates: [{ type: 3, release_date: "2020-05-01T00:00:00.000Z" }],
                        },
                    ],
                }),
            };

            redis.get = async () => null;
            redis.set = async () => "OK";
            tmdbClient.get = async (url, config) => {
                assert.equal(config?.params?.append_to_response, "credits,release_dates");
                const match = /^\/movie\/(\d+)$/.exec(url);
                const tmdbId = match ? Number(match[1]) : null;
                const payload = tmdbId ? movieStateByTmdbId[tmdbId] : null;
                if (!payload) {
                    const err = new Error("Not found");
                    err.statusCode = 404;
                    throw err;
                }
                return { data: payload };
            };

            Movie.findOne = async ({ tmdbId }) =>
                movieStore.find((m) => m.tmdbId === Number(tmdbId)) ?? null;
            Movie.findById = async (id) =>
                movieStore.find((m) => m._id.toString() === id.toString()) ?? null;
            Movie.create = async (movieData) => {
                const doc = {
                    _id: new mongoose.Types.ObjectId(),
                    ...movieData,
                };
                movieStore.push(doc);
                return doc;
            };
            Movie.findByIdAndUpdate = async (id, update) => {
                const idx = movieStore.findIndex((m) => m._id.toString() === id.toString());
                if (idx === -1) return null;
                movieStore[idx] = { ...movieStore[idx], ...update };
                return movieStore[idx];
            };

            Review.findOne = async ({ userId: uId, movieId }) =>
                reviewStore.find(
                    (r) =>
                        r.userId.toString() === uId.toString() &&
                        r.movieId.toString() === movieId.toString()
                ) ?? null;
            Review.create = async (data) => {
                const now = new Date().toISOString();
                const doc = {
                    _id: new mongoose.Types.ObjectId(),
                    ...data,
                    createdAt: now,
                    updatedAt: now,
                };
                reviewStore.unshift(doc);
                return doc;
            };
            Review.find = (filter) => {
                const matches = reviewStore.filter((r) => {
                    if (filter.movieId && r.movieId.toString() !== filter.movieId.toString()) {
                        return false;
                    }
                    return true;
                });
                const chain = {
                    populate: () => chain,
                    sort: async () =>
                        matches.map((r) => ({
                            ...r,
                            userId: { _id: r.userId, name: "Member", avatar: null },
                        })),
                };
                return chain;
            };
            Review.aggregate = async (pipeline) => {
                const matchId = pipeline?.[0]?.$match?.movieId;
                const counts = new Map();
                for (const item of reviewStore) {
                    if (matchId && item.movieId.toString() !== matchId.toString()) continue;
                    counts.set(item.verdict, (counts.get(item.verdict) ?? 0) + 1);
                }
                return Array.from(counts.entries()).map(([_id, count]) => ({ _id, count }));
            };
            Review.findById = async (id) =>
                reviewStore.find((r) => r._id.toString() === id.toString()) ?? null;
            Review.findByIdAndUpdate = async (id, data) => {
                const idx = reviewStore.findIndex((r) => r._id.toString() === id.toString());
                if (idx === -1) return null;
                reviewStore[idx] = { ...reviewStore[idx], ...data };
                return reviewStore[idx];
            };
            Review.findByIdAndDelete = async (id) => {
                const idx = reviewStore.findIndex((r) => r._id.toString() === id.toString());
                if (idx === -1) return null;
                const [removed] = reviewStore.splice(idx, 1);
                return removed;
            };
        });

        after(() => {
            redis.get = originals.redisGet;
            redis.set = originals.redisSet;
            tmdbClient.get = originals.tmdbGet;
            Movie.findOne = originals.movieFindOne;
            Movie.findById = originals.movieFindById;
            Movie.create = originals.movieCreate;
            Movie.findByIdAndUpdate = originals.movieFindByIdAndUpdate;
            Review.findOne = originals.reviewFindOne;
            Review.create = originals.reviewCreate;
            Review.find = originals.reviewFind;
            Review.aggregate = originals.reviewAggregate;
            Review.findById = originals.reviewFindById;
            Review.findByIdAndUpdate = originals.reviewFindByIdAndUpdate;
            Review.findByIdAndDelete = originals.reviewFindByIdAndDelete;
        });

        test("POST/PATCH enforce release eligibility while DELETE and AI Companion remain available", async () => {
            const app = createApp({ trustProxy: false });
            const { baseUrl, close } = await startTestServer(app);

            try {
                // Summary for upcoming movie without Mongo record still includes UPCOMING eligibility
                const upcomingGet = await fetch(`${baseUrl}/api/v1/reviews/movie/1002`);
                assert.equal(upcomingGet.status, 200);
                const upcomingJson = await upcomingGet.json();
                assert.deepEqual(upcomingJson.data.eligibility, {
                    eligible: false,
                    reason: "UPCOMING",
                    releaseDate: "2099-12-25",
                });
                assert.equal(upcomingJson.data.kagoraMeter.status, "UNRATED");

                // POST rejects upcoming and cancelled movies with 403
                const postUpcoming = await fetch(`${baseUrl}/api/v1/reviews/1002`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${signToken(userId)}`,
                    },
                    body: JSON.stringify({ verdict: "ABSOLUTE_CINEMA", review: "Early hype" }),
                });
                assert.equal(postUpcoming.status, 403);

                const postCancelled = await fetch(`${baseUrl}/api/v1/reviews/1003`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${signToken(userId)}`,
                    },
                    body: JSON.stringify({ verdict: "BRO_NEVER_AGAIN", review: "Cancelled" }),
                });
                assert.equal(postCancelled.status, 403);

                // POST succeeds for eligible movie 1001 even if stale Mongo Movie existed first
                await Movie.create({
                    tmdbId: 1001,
                    title: "Movie 1001",
                    releaseDate: "2099-01-01",
                    releaseYear: 2099,
                    status: "Planned",
                });
                const postEligible = await fetch(`${baseUrl}/api/v1/reviews/1001`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${signToken(userId)}`,
                    },
                    body: JSON.stringify({ verdict: "CERTIFIED_BANGER", review: "Great!" }),
                });
                assert.equal(postEligible.status, 201);
                const created = await postEligible.json();
                const reviewId = created.data._id;

                // AI Companion continues receiving array of reviews
                const aiResult = await getMovieReviewsAITool.invoke({ tmdbId: "1001" });
                assert.equal(aiResult.count, 1);
                assert.equal(aiResult.items[0].verdict, "CERTIFIED_BANGER");

                // If movie 1001 becomes cancelled/ineligible later:
                movieStateByTmdbId[1001] = buildTmdbPayload(1001, {
                    status: "Canceled",
                    releaseDates: [
                        {
                            iso_3166_1: "US",
                            release_dates: [{ type: 3, release_date: "2020-05-01T00:00:00.000Z" }],
                        },
                    ],
                });

                // Existing review remains visible and meter stays accurate in summary
                const summaryAfterChange = await fetch(`${baseUrl}/api/v1/reviews/movie/1001`);
                const summaryJson = await summaryAfterChange.json();
                assert.equal(summaryJson.data.reviews.length, 1);
                assert.equal(summaryJson.data.kagoraMeter.totalReviews, 1);
                assert.equal(summaryJson.data.eligibility.eligible, false);
                assert.equal(summaryJson.data.eligibility.reason, "CANCELLED");

                // PATCH is rejected while movie is ineligible
                const patchIneligible = await fetch(`${baseUrl}/api/v1/reviews/${reviewId}`, {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${signToken(userId)}`,
                    },
                    body: JSON.stringify({ verdict: "LOWKEY_GOOD", review: "Edited" }),
                });
                assert.equal(patchIneligible.status, 403);

                // DELETE remains available for the owner regardless of eligibility
                const deleteIneligible = await fetch(`${baseUrl}/api/v1/reviews/${reviewId}`, {
                    method: "DELETE",
                    headers: { Authorization: `Bearer ${signToken(userId)}` },
                });
                assert.equal(deleteIneligible.status, 200);
            } finally {
                await close();
            }
        });
    });
});
