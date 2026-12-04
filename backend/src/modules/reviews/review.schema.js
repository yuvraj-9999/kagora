import { z } from "zod";
import { REVIEW_VERDICTS } from "./review.verdicts.js";

export const reviewBodySchema = z.object({
    verdict: z.enum(REVIEW_VERDICTS, {
        error: "Please select a valid verdict.",
    }),

    review: z.string()
        .trim()
        .min(1, "Review is required"),
});

export const reviewIdSchema = z.object({
    reviewId: z.string().regex(
        /^[a-f\d]{24}$/i,
        "Invalid review ID"
    ),
});

export const batchMovieVerdictsSchema = z.object({
    tmdbIds: z
        .string()
        .trim()
        .regex(
            /^\d+(?:\s*,\s*\d+)*$/,
            "tmdbIds must be a comma-separated list of positive integers"
        )
        .transform((raw) => {
            const unique = new Set();
            for (const part of raw.split(",")) {
                const parsed = Number.parseInt(part.trim(), 10);
                if (Number.isInteger(parsed) && parsed > 0) {
                    unique.add(parsed);
                }
            }
            return Array.from(unique);
        })
        .refine((ids) => ids.length >= 1 && ids.length <= 50, {
            message: "Provide between 1 and 50 valid movie IDs.",
        }),
});