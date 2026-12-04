import {
    createReview,
    getBatchMovieVerdicts,
    getMovieReviewsSummary,
    updateReview,
    deleteReview,
} from "./review.service.js";


export const createReviewController = async (req, res, next) => {
    try {
        const { tmdbId, verdict, review } = req.validated;

        const result = await createReview(
            req.user.id,
            Number(tmdbId),
            {
                verdict,
                review,
            }
        );

        return res.status(201).json({
            success: true,
            message: "Review created successfully",
            data: result,
        });

    } catch (error) {
        next(error);
    }
};


export const getMovieReviewsController = async (req, res, next) => {
    try {
        const { tmdbId } = req.validated;

        const result = await getMovieReviewsSummary(Number(tmdbId));

        return res.status(200).json({
            success: true,
            data: result,
        });

    } catch (error) {
        next(error);
    }
};

export const getBatchMovieVerdictsController = async (req, res, next) => {
    try {
        const { tmdbIds } = req.validated;

        const verdicts = await getBatchMovieVerdicts(tmdbIds);

        return res.status(200).json({
            success: true,
            data: verdicts,
        });
    } catch (error) {
        next(error);
    }
};


export const updateReviewController = async (req, res, next) => {
    try {
        const { reviewId, verdict, review } = req.validated;

        const result = await updateReview(
            req.user.id,
            reviewId,
            {
                verdict,
                review,
            }
        );

        return res.status(200).json({
            success: true,
            message: "Review updated successfully",
            data: result,
        });

    } catch (error) {
        next(error);
    }
};


export const deleteReviewController = async (req, res, next) => {
    try {
        const { reviewId } = req.validated;

        const result = await deleteReview(
            req.user.id,
            reviewId
        );

        return res.status(200).json({
            success: true,
            message: result.message,
        });

    } catch (error) {
        next(error);
    }
};