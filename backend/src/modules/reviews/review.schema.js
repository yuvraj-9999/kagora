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