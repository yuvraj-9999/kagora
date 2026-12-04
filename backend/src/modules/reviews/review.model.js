import mongoose from "mongoose";
import { REVIEW_VERDICTS } from "./review.verdicts.js";

const reviewSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        movieId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Movie",
            required: true,
        },

        verdict: {
            type: String,
            enum: REVIEW_VERDICTS,
            required: true,
        },

        // Preserved optionally for historical documents migrated from 1–10 ratings.
        legacyRating: {
            type: Number,
            min: 1,
            max: 10,
        },

        review: {
            type: String,
            required: true,
            trim: true,
        },
    },
    {
        timestamps: true,
    }
);

reviewSchema.index(
    { userId: 1, movieId: 1 },
    { unique: true }
);

reviewSchema.index(
    { movieId: 1, createdAt: -1 }
);

export const Review = mongoose.model("Review", reviewSchema);