import { pathToFileURL } from "node:url";
import mongoose from "mongoose";
import dotenv from "dotenv";
import {
    REVIEW_VERDICTS,
    mapLegacyRatingToVerdict,
} from "../../src/modules/reviews/review.verdicts.js";

/**
 * Idempotently migrates historical numerical `rating` (1–10) review documents to
 * categorical `verdict` values while preserving `legacyRating`.
 */
export const migrateReviewsCollection = async (
    collection,
    { dryRun = true } = {}
) => {
    const missingVerdictFilter = {
        $or: [
            { verdict: { $exists: false } },
            { verdict: null },
            { verdict: { $nin: REVIEW_VERDICTS } },
        ],
    };

    const totalDocuments = await collection.countDocuments({});
    const candidates = await collection.find(missingVerdictFilter).toArray();

    const operations = [];
    const skippedIds = [];
    const conversionCounts = Object.fromEntries(
        REVIEW_VERDICTS.map((verdict) => [verdict, 0])
    );

    for (const doc of candidates) {
        if (typeof doc.rating !== "number" || !Number.isFinite(doc.rating) || doc.rating < 1 || doc.rating > 10) {
            skippedIds.push(String(doc._id));
            continue;
        }

        const verdict = mapLegacyRatingToVerdict(doc.rating);
        conversionCounts[verdict] += 1;

        operations.push({
            updateOne: {
                filter: {
                    _id: doc._id,
                    ...missingVerdictFilter,
                },
                update: {
                    $set: {
                        verdict,
                        legacyRating: doc.legacyRating ?? doc.rating,
                    },
                },
            },
        });
    }

    let modifiedCount = 0;
    if (!dryRun && operations.length > 0) {
        const result = await collection.bulkWrite(operations, { ordered: false });
        modifiedCount = result.modifiedCount ?? result.nModified ?? 0;
    }

    const remainingInvalid = await collection.countDocuments(missingVerdictFilter);

    return {
        dryRun,
        totalDocuments,
        candidatesFound: candidates.length,
        plannedUpdates: operations.length,
        modifiedCount,
        skippedInvalidCount: skippedIds.length,
        skippedIds,
        conversionCounts,
        remainingMissingOrInvalid: dryRun
            ? Math.max(0, remainingInvalid - operations.length)
            : remainingInvalid,
    };
};

const runCli = async () => {
    dotenv.config({ path: new URL("../../.env", import.meta.url) });
    const apply = process.argv.includes("--apply");
    const dryRun = !apply;

    if (!process.env.MONGODB_URI) {
        console.error("MONGODB_URI is required to run review migration.");
        process.exit(1);
    }

    await mongoose.connect(process.env.MONGODB_URI);
    try {
        const collection = mongoose.connection.db.collection("reviews");
        const summary = await migrateReviewsCollection(collection, { dryRun });
        console.log(
            JSON.stringify(
                {
                    mode: dryRun ? "DRY_RUN" : "APPLIED",
                    ...summary,
                },
                null,
                2
            )
        );
    } finally {
        await mongoose.disconnect();
    }
};

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
    runCli().catch((err) => {
        console.error("Review migration failed:", err?.message || "Unknown error");
        process.exit(1);
    });
}
