import test, { after, beforeEach, describe } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";

process.env.JWT_ACCESS_SECRET = "test-access-secret-for-review-verdicts";
process.env.JWT_REFRESH_SECRET = "test-refresh-secret-for-review-verdicts";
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
    REVIEW_VERDICTS,
    calculateOverallVerdict,
    computeKagoraMeter,
    mapLegacyRatingToVerdict,
    normalizeVerdictPercentages,
} = await import("../src/modules/reviews/review.verdicts.js");
const { reviewBodySchema } = await import("../src/modules/reviews/review.schema.js");
const { Review } = await import("../src/modules/reviews/review.model.js");
const { Movie } = await import("../src/modules/movies/movie.model.js");
const { tmdbClient } = await import("../src/integrations/tmdb/index.js");
const { redis } = await import("../src/integrations/redis/redis.client.js");
const {
    getMovieReviewsAITool,
    getMyReviewsAITool,
} = await import("../src/ai/tools/review.tools.js");
const { migrateReviewsCollection } = await import(
    "../scripts/migrations/migrateReviewRatingsToVerdicts.js"
);
const { createApp } = await import("../src/app.js");
const { bullmqConnection } = await import("../src/integrations/redis/bullmq.connection.js");
bullmqConnection.disconnect();

const startTestServer = async (app) => {
    const server = http.createServer(app);
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    const addr = server.address();
    return {
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise((resolve, reject) => server.close((e) => (e ? reject(e) : resolve()))),
    };
};

describe("Verdict system calculation, validation, API, AI tools, and migration", () => {
    describe("Schema validation & verdict calculations", () => {
        test("accepts all four official verdict enum values and rejects invalid or missing values", () => {
            for (const verdict of REVIEW_VERDICTS) {
                const parsed = reviewBodySchema.safeParse({
                    verdict,
                    review: "Memorable cinematography and score.",
                });
                assert.equal(parsed.success, true, `Expected ${verdict} to be valid`);
            }

            const missing = reviewBodySchema.safeParse({ review: "Missing verdict" });
            assert.equal(missing.success, false);
            assert.ok(missing.error.flatten().fieldErrors.verdict?.length);

            const numericLegacy = reviewBodySchema.safeParse({
                rating: 9,
                review: "Legacy numeric rating",
            });
            assert.equal(numericLegacy.success, false);
            assert.ok(numericLegacy.error.flatten().fieldErrors.verdict?.length);

            const invalid = reviewBodySchema.safeParse({
                verdict: "MID",
                review: "Invalid enum",
            });
            assert.equal(invalid.success, false);
            assert.ok(invalid.error.flatten().fieldErrors.verdict?.length);
        });

        test("calculateOverallVerdict obeys range boundaries and rounds midpoint ties upward", () => {
            assert.equal(calculateOverallVerdict(0, 0), null);
            assert.equal(calculateOverallVerdict(1, 1), "BRO_NEVER_AGAIN"); // 1.00
            assert.equal(calculateOverallVerdict(149, 100), "BRO_NEVER_AGAIN"); // 1.49
            assert.equal(calculateOverallVerdict(3, 2), "LOWKEY_GOOD"); // 1.50 tie -> rounds up
            assert.equal(calculateOverallVerdict(249, 100), "LOWKEY_GOOD"); // 2.49
            assert.equal(calculateOverallVerdict(5, 2), "CERTIFIED_BANGER"); // 2.50 tie -> rounds up
            assert.equal(calculateOverallVerdict(349, 100), "CERTIFIED_BANGER"); // 3.49
            assert.equal(calculateOverallVerdict(7, 2), "ABSOLUTE_CINEMA"); // 3.50 tie -> rounds up
            assert.equal(calculateOverallVerdict(4, 1), "ABSOLUTE_CINEMA"); // 4.00
        });

        test("computeKagoraMeter returns UNRATED, PROVISIONAL, OFFICIAL and normalizes percentages to 100", () => {
            const unrated = computeKagoraMeter([]);
            assert.equal(unrated.status, "UNRATED");
            assert.equal(unrated.overallVerdict, null);
            assert.equal(unrated.totalReviews, 0);
            for (const v of REVIEW_VERDICTS) {
                assert.deepEqual(unrated.distribution[v], { count: 0, percentage: 0 });
            }

            // 3 reviews split evenly across 3 categories (33.33% each -> largest remainder sums to 100)
            const provisionalSplit = computeKagoraMeter([
                { _id: "LOWKEY_GOOD", count: 1 },
                { _id: "CERTIFIED_BANGER", count: 1 },
                { _id: "ABSOLUTE_CINEMA", count: 1 },
            ]);
            assert.equal(provisionalSplit.status, "PROVISIONAL");
            assert.equal(provisionalSplit.totalReviews, 3);
            assert.equal(provisionalSplit.overallVerdict, "CERTIFIED_BANGER"); // avg = 3.0
            const sumPercentages = REVIEW_VERDICTS.reduce(
                (acc, v) => acc + provisionalSplit.distribution[v].percentage,
                0
            );
            assert.equal(sumPercentages, 100);

            // 4 reviews -> still PROVISIONAL
            const fourReviews = computeKagoraMeter([
                { _id: "BRO_NEVER_AGAIN", count: 2 },
                { _id: "LOWKEY_GOOD", count: 2 },
            ]);
            assert.equal(fourReviews.status, "PROVISIONAL");
            assert.equal(fourReviews.overallVerdict, "LOWKEY_GOOD"); // 1.50 midpoint rounds up

            // 5+ reviews -> OFFICIAL
            const official = computeKagoraMeter([
                { _id: "ABSOLUTE_CINEMA", count: 4 },
                { _id: "CERTIFIED_BANGER", count: 1 },
            ]);
            assert.equal(official.status, "OFFICIAL");
            assert.equal(official.totalReviews, 5);
            assert.equal(official.overallVerdict, "ABSOLUTE_CINEMA"); // (16+3)/5 = 3.8
            assert.equal(official.distribution.ABSOLUTE_CINEMA.percentage, 80);
            assert.equal(official.distribution.CERTIFIED_BANGER.percentage, 20);
        });

        test("normalizeVerdictPercentages handles zero totals and fractional remainders deterministically", () => {
            assert.deepEqual(normalizeVerdictPercentages({}, 0), {
                BRO_NEVER_AGAIN: 0,
                LOWKEY_GOOD: 0,
                CERTIFIED_BANGER: 0,
                ABSOLUTE_CINEMA: 0,
            });

            const pct = normalizeVerdictPercentages(
                {
                    BRO_NEVER_AGAIN: 1,
                    LOWKEY_GOOD: 1,
                    CERTIFIED_BANGER: 1,
                    ABSOLUTE_CINEMA: 4,
                },
                7
            );
            const sum = Object.values(pct).reduce((a, b) => a + b, 0);
            assert.equal(sum, 100);
        });
    });

    describe("API endpoints, ownership, meter updates, and AI Companion compatibility", () => {
        const userAId = new mongoose.Types.ObjectId().toString();
        const userBId = new mongoose.Types.ObjectId().toString();
        const movieObjectId = new mongoose.Types.ObjectId();
        const tmdbId = 27205;

        const signToken = (userId) =>
            jwt.sign({ userId }, process.env.JWT_ACCESS_SECRET, { expiresIn: "15m" });

        let reviewStore = [];
        const originals = {
            movieFindOne: Movie.findOne,
            movieFindById: Movie.findById,
            movieFindByIdAndUpdate: Movie.findByIdAndUpdate,
            reviewFindOne: Review.findOne,
            reviewCreate: Review.create,
            reviewFind: Review.find,
            reviewAggregate: Review.aggregate,
            reviewFindById: Review.findById,
            reviewFindByIdAndUpdate: Review.findByIdAndUpdate,
            reviewFindByIdAndDelete: Review.findByIdAndDelete,
            tmdbGet: tmdbClient.get,
            redisGet: redis.get,
            redisSet: redis.set,
        };

        beforeEach(() => {
            reviewStore = [];

            redis.get = async () => null;
            redis.set = async () => "OK";
            tmdbClient.get = async (url) => {
                if (url === `/movie/${tmdbId}`) {
                    return {
                        data: {
                            id: tmdbId,
                            title: "Inception",
                            original_title: "Inception",
                            overview: "Dream heist.",
                            release_date: "2010-07-16",
                            vote_average: 8.4,
                            poster_path: null,
                            backdrop_path: null,
                            original_language: "en",
                            tagline: "",
                            runtime: 148,
                            status: "Released",
                            homepage: "",
                            imdb_id: "tt1375666",
                            credits: { crew: [], cast: [] },
                            release_dates: {
                                results: [
                                    {
                                        iso_3166_1: "US",
                                        release_dates: [
                                            { type: 3, release_date: "2010-07-16T00:00:00.000Z" },
                                        ],
                                    },
                                ],
                            },
                        },
                    };
                }
                throw new Error(`Unexpected TMDB call: ${url}`);
            };

            Movie.findOne = async ({ tmdbId: id }) =>
                Number(id) === tmdbId
                    ? {
                          _id: movieObjectId,
                          tmdbId,
                          title: "Inception",
                          releaseDate: "2010-07-16",
                          releaseYear: 2010,
                          status: "Released",
                      }
                    : null;

            Movie.findById = async (id) =>
                id.toString() === movieObjectId.toString()
                    ? {
                          _id: movieObjectId,
                          tmdbId,
                          title: "Inception",
                          releaseDate: "2010-07-16",
                          releaseYear: 2010,
                          status: "Released",
                      }
                    : null;

            Movie.findByIdAndUpdate = async (id, update) => ({
                _id: id,
                tmdbId,
                title: "Inception",
                ...update,
            });

            Review.findOne = async ({ userId, movieId }) =>
                reviewStore.find(
                    (r) =>
                        r.userId.toString() === userId.toString() &&
                        r.movieId.toString() === movieId.toString()
                ) ?? null;

            Review.create = async (data) => {
                const now = new Date().toISOString();
                const doc = {
                    _id: new mongoose.Types.ObjectId(),
                    userId: data.userId,
                    movieId: data.movieId,
                    verdict: data.verdict,
                    review: data.review,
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
                    if (filter.userId && r.userId.toString() !== filter.userId.toString()) {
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
                reviewStore[idx] = {
                    ...reviewStore[idx],
                    ...data,
                    updatedAt: new Date().toISOString(),
                };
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
            Movie.findOne = originals.movieFindOne;
            Movie.findById = originals.movieFindById;
            Movie.findByIdAndUpdate = originals.movieFindByIdAndUpdate;
            Review.findOne = originals.reviewFindOne;
            Review.create = originals.reviewCreate;
            Review.find = originals.reviewFind;
            Review.aggregate = originals.reviewAggregate;
            Review.findById = originals.reviewFindById;
            Review.findByIdAndUpdate = originals.reviewFindByIdAndUpdate;
            Review.findByIdAndDelete = originals.reviewFindByIdAndDelete;
            tmdbClient.get = originals.tmdbGet;
            redis.get = originals.redisGet;
            redis.set = originals.redisSet;
        });

        test("supports create, edit, delete, ownership checks, live meter recalculation, and AI tools", async () => {
            const app = createApp({ trustProxy: false });
            const { baseUrl, close } = await startTestServer(app);

            try {
                // Initially UNRATED
                const initialGet = await fetch(`${baseUrl}/api/v1/reviews/movie/${tmdbId}`);
                assert.equal(initialGet.status, 200);
                const initialJson = await initialGet.json();
                assert.deepEqual(initialJson.data.reviews, []);
                assert.equal(initialJson.data.kagoraMeter.status, "UNRATED");
                assert.equal(initialJson.data.kagoraMeter.overallVerdict, null);

                // Invalid verdict rejected
                const badCreate = await fetch(`${baseUrl}/api/v1/reviews/${tmdbId}`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${signToken(userAId)}`,
                    },
                    body: JSON.stringify({ verdict: "INVALID", review: "Test" }),
                });
                assert.equal(badCreate.status, 400);

                // Create review by user A
                const createdRes = await fetch(`${baseUrl}/api/v1/reviews/${tmdbId}`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${signToken(userAId)}`,
                    },
                    body: JSON.stringify({
                        verdict: "ABSOLUTE_CINEMA",
                        review: "Unforgettable sound design.",
                    }),
                });
                assert.equal(createdRes.status, 201);
                const createdJson = await createdRes.json();
                assert.equal(createdJson.data.verdict, "ABSOLUTE_CINEMA");
                const reviewId = createdJson.data._id;

                // Meter reflects PROVISIONAL ABSOLUTE_CINEMA
                const afterCreate = await fetch(`${baseUrl}/api/v1/reviews/movie/${tmdbId}`);
                const afterCreateJson = await afterCreate.json();
                assert.equal(afterCreateJson.data.reviews.length, 1);
                assert.equal(afterCreateJson.data.kagoraMeter.status, "PROVISIONAL");
                assert.equal(afterCreateJson.data.kagoraMeter.overallVerdict, "ABSOLUTE_CINEMA");
                assert.equal(afterCreateJson.data.kagoraMeter.totalReviews, 1);

                // Ownership enforced on PATCH and DELETE by user B
                const forbiddenEdit = await fetch(`${baseUrl}/api/v1/reviews/${reviewId}`, {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${signToken(userBId)}`,
                    },
                    body: JSON.stringify({
                        verdict: "BRO_NEVER_AGAIN",
                        review: "Hijack attempt",
                    }),
                });
                assert.equal(forbiddenEdit.status, 403);

                const forbiddenDelete = await fetch(`${baseUrl}/api/v1/reviews/${reviewId}`, {
                    method: "DELETE",
                    headers: { Authorization: `Bearer ${signToken(userBId)}` },
                });
                assert.equal(forbiddenDelete.status, 403);

                // Edit by owner updates verdict and recalculates meter
                const editedRes = await fetch(`${baseUrl}/api/v1/reviews/${reviewId}`, {
                    method: "PATCH",
                    headers: {
                        "Content-Type": "application/json",
                        Authorization: `Bearer ${signToken(userAId)}`,
                    },
                    body: JSON.stringify({
                        verdict: "CERTIFIED_BANGER",
                        review: "Revised after second watch.",
                    }),
                });
                assert.equal(editedRes.status, 200);
                const editedJson = await editedRes.json();
                assert.equal(editedJson.data.verdict, "CERTIFIED_BANGER");

                const afterEdit = await fetch(`${baseUrl}/api/v1/reviews/movie/${tmdbId}`);
                const afterEditJson = await afterEdit.json();
                assert.equal(afterEditJson.data.kagoraMeter.overallVerdict, "CERTIFIED_BANGER");

                // AI Companion tools stay array-compatible with verdict values
                const aiMovieReviews = await getMovieReviewsAITool.invoke({
                    tmdbId: String(tmdbId),
                });
                assert.equal(aiMovieReviews.count, 1);
                assert.equal(aiMovieReviews.items[0].verdict, "CERTIFIED_BANGER");

                const aiMyReviews = await getMyReviewsAITool.invoke(
                    {},
                    { context: { userId: userAId } }
                );
                assert.equal(aiMyReviews.count, 1);
                assert.equal(aiMyReviews.items[0].verdict, "CERTIFIED_BANGER");

                // Delete by owner returns meter to UNRATED
                const deleteRes = await fetch(`${baseUrl}/api/v1/reviews/${reviewId}`, {
                    method: "DELETE",
                    headers: { Authorization: `Bearer ${signToken(userAId)}` },
                });
                assert.equal(deleteRes.status, 200);

                const afterDelete = await fetch(`${baseUrl}/api/v1/reviews/movie/${tmdbId}`);
                const afterDeleteJson = await afterDelete.json();
                assert.equal(afterDeleteJson.data.kagoraMeter.status, "UNRATED");
                assert.equal(afterDeleteJson.data.kagoraMeter.totalReviews, 0);
            } finally {
                await close();
            }
        });
    });

    describe("Historical rating migration idempotency", () => {
        test("converts 1-10 ratings to approved verdicts, preserves legacyRating, and is idempotent", async () => {
            assert.equal(mapLegacyRatingToVerdict(1), "BRO_NEVER_AGAIN");
            assert.equal(mapLegacyRatingToVerdict(3), "BRO_NEVER_AGAIN");
            assert.equal(mapLegacyRatingToVerdict(4), "LOWKEY_GOOD");
            assert.equal(mapLegacyRatingToVerdict(6), "LOWKEY_GOOD");
            assert.equal(mapLegacyRatingToVerdict(7), "CERTIFIED_BANGER");
            assert.equal(mapLegacyRatingToVerdict(8), "CERTIFIED_BANGER");
            assert.equal(mapLegacyRatingToVerdict(9), "ABSOLUTE_CINEMA");
            assert.equal(mapLegacyRatingToVerdict(10), "ABSOLUTE_CINEMA");

            const docs = [
                { _id: "1", rating: 2, review: "Rough watch" },
                { _id: "2", rating: 5, review: "Decent enough" },
                { _id: "3", rating: 8, review: "Great film" },
                { _id: "4", rating: 10, review: "Masterpiece" },
                { _id: "5", verdict: "LOWKEY_GOOD", legacyRating: 4, review: "Already migrated" },
            ];

            const matchesFilter = (doc, filter) => {
                if (filter.$or) {
                    return filter.$or.some((clause) => {
                        if (clause.verdict?.$exists === false) return doc.verdict === undefined;
                        if (clause.verdict === null) return doc.verdict === null;
                        if (clause.verdict?.$nin) return !clause.verdict.$nin.includes(doc.verdict);
                        return false;
                    });
                }
                return true;
            };

            const mockCollection = {
                async countDocuments(filter) {
                    return docs.filter((d) => matchesFilter(d, filter)).length;
                },
                find(filter) {
                    return {
                        async toArray() {
                            return docs.filter((d) => matchesFilter(d, filter));
                        },
                    };
                },
                async bulkWrite(operations) {
                    let modifiedCount = 0;
                    for (const op of operations) {
                        const target = docs.find(
                            (d) => d._id === op.updateOne.filter._id && matchesFilter(d, op.updateOne.filter)
                        );
                        if (target) {
                            Object.assign(target, op.updateOne.update.$set);
                            modifiedCount += 1;
                        }
                    }
                    return { modifiedCount };
                },
            };

            const dryRunResult = await migrateReviewsCollection(mockCollection, { dryRun: true });
            assert.equal(dryRunResult.plannedUpdates, 4);
            assert.equal(dryRunResult.modifiedCount, 0);
            assert.equal(docs[0].verdict, undefined);

            const applyResult = await migrateReviewsCollection(mockCollection, { dryRun: false });
            assert.equal(applyResult.modifiedCount, 4);
            assert.equal(applyResult.remainingMissingOrInvalid, 0);
            assert.equal(docs[0].verdict, "BRO_NEVER_AGAIN");
            assert.equal(docs[0].legacyRating, 2);
            assert.equal(docs[1].verdict, "LOWKEY_GOOD");
            assert.equal(docs[2].verdict, "CERTIFIED_BANGER");
            assert.equal(docs[3].verdict, "ABSOLUTE_CINEMA");
            assert.equal(docs[4].verdict, "LOWKEY_GOOD");

            // Re-running must be a strict no-op
            const secondRun = await migrateReviewsCollection(mockCollection, { dryRun: false });
            assert.equal(secondRun.candidatesFound, 0);
            assert.equal(secondRun.modifiedCount, 0);
        });
    });

    describe("Batch movie verdicts endpoint (/api/v1/reviews/movies/verdicts)", () => {
        const originals = {
            movieFind: Movie.find,
            reviewAggregate: Review.aggregate,
        };

        after(() => {
            Movie.find = originals.movieFind;
            Review.aggregate = originals.reviewAggregate;
        });

        test("returns batched Kagora Dial summaries across UNRATED, PROVISIONAL, and all four OFFICIAL verdicts in one query", async () => {
            const id101 = new mongoose.Types.ObjectId();
            const id102 = new mongoose.Types.ObjectId();
            const id103 = new mongoose.Types.ObjectId();
            const id104 = new mongoose.Types.ObjectId();
            const id105 = new mongoose.Types.ObjectId();

            let aggregateCalls = 0;

            Movie.find = (filter) => ({
                lean: async () => {
                    const requested = new Set(filter?.tmdbId?.$in ?? []);
                    return [
                        { _id: id101, tmdbId: 101 },
                        { _id: id102, tmdbId: 102 },
                        { _id: id103, tmdbId: 103 },
                        { _id: id104, tmdbId: 104 },
                        { _id: id105, tmdbId: 105 },
                    ].filter((m) => requested.has(m.tmdbId));
                },
            });

            Review.aggregate = async () => {
                aggregateCalls += 1;
                return [
                    { _id: { movieId: id101, verdict: "ABSOLUTE_CINEMA" }, count: 5 },
                    { _id: { movieId: id102, verdict: "CERTIFIED_BANGER" }, count: 5 },
                    { _id: { movieId: id103, verdict: "LOWKEY_GOOD" }, count: 5 },
                    { _id: { movieId: id104, verdict: "BRO_NEVER_AGAIN" }, count: 5 },
                    { _id: { movieId: id105, verdict: "ABSOLUTE_CINEMA" }, count: 3 },
                ];
            };

            const app = createApp({ trustProxy: false });
            const { baseUrl, close } = await startTestServer(app);

            try {
                const badReq = await fetch(`${baseUrl}/api/v1/reviews/movies/verdicts?tmdbIds=abc`);
                assert.equal(badReq.status, 400);

                const res = await fetch(
                    `${baseUrl}/api/v1/reviews/movies/verdicts?tmdbIds=101,102,103,104,105,106,101`
                );
                assert.equal(res.status, 200);
                const json = await res.json();
                assert.equal(json.success, true);
                assert.equal(aggregateCalls, 1);

                assert.equal(json.data["101"].status, "OFFICIAL");
                assert.equal(json.data["101"].overallVerdict, "ABSOLUTE_CINEMA");
                assert.equal(json.data["102"].status, "OFFICIAL");
                assert.equal(json.data["102"].overallVerdict, "CERTIFIED_BANGER");
                assert.equal(json.data["103"].status, "OFFICIAL");
                assert.equal(json.data["103"].overallVerdict, "LOWKEY_GOOD");
                assert.equal(json.data["104"].status, "OFFICIAL");
                assert.equal(json.data["104"].overallVerdict, "BRO_NEVER_AGAIN");

                // Provisional (3 reviews) and Unrated (106 absent)
                assert.equal(json.data["105"].status, "PROVISIONAL");
                assert.equal(json.data["105"].totalReviews, 3);
                assert.equal(json.data["106"], undefined);
            } finally {
                await close();
            }
        });
    });
});
