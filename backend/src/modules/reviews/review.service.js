import AppError from "../../shared/errors/AppError.js";
import * as reviewRepository from "./review.repository.js";
import * as movieRepository from "../movies/movie.repository.js";
import { getMovieDetails } from "../movies/movie.service.js";
import { computeKagoraMeter } from "./review.verdicts.js";
import {
    evaluateMovieReleaseEligibility,
    getIneligibleReviewErrorMessage,
} from "./review.eligibility.js";

export const createReview = async (userId, tmdbId, { verdict, review }) => {
    const movieDetails = await getMovieDetails(tmdbId);
    const eligibility = evaluateMovieReleaseEligibility(movieDetails);

    if (!eligibility.eligible) {
        throw new AppError(getIneligibleReviewErrorMessage(eligibility), 403);
    }

    let movie = await movieRepository.findByTmdbId(tmdbId);

    if (!movie) {
        movie = await movieRepository.create(movieDetails);
    } else {
        movie = await movieRepository.syncReleaseMetadata(movie, movieDetails);
    }

    const existingReview = await reviewRepository.findByUserAndMovie(userId, movie._id);

    if (existingReview) {
        throw new AppError("You have already reviewed this movie", 409);
    }

    return reviewRepository.create({
        userId,
        movieId: movie._id,
        verdict,
        review,
    });
};

export const getMovieReviews = async (tmdbId) => {
    const movie = await movieRepository.findByTmdbId(tmdbId);

    if (!movie) {
        return [];
    }

    return reviewRepository.findByMovie(movie._id);
};

export const getMovieReviewsSummary = async (tmdbId) => {
    const [movieDetails, movie] = await Promise.all([
        getMovieDetails(tmdbId),
        movieRepository.findByTmdbId(tmdbId),
    ]);

    const eligibility = evaluateMovieReleaseEligibility(movieDetails);

    if (!movie) {
        return {
            reviews: [],
            kagoraMeter: computeKagoraMeter([]),
            eligibility,
        };
    }

    const [reviews, aggregatedVerdicts] = await Promise.all([
        reviewRepository.findByMovie(movie._id),
        reviewRepository.aggregateVerdictsByMovie(movie._id),
    ]);

    return {
        reviews,
        kagoraMeter: computeKagoraMeter(aggregatedVerdicts),
        eligibility,
    };
};

export const getBatchMovieVerdicts = async (tmdbIds) => {
    if (!Array.isArray(tmdbIds) || tmdbIds.length === 0) {
        return {};
    }

    const movies = await movieRepository.findByTmdbIds(tmdbIds);
    if (!Array.isArray(movies) || movies.length === 0) {
        return {};
    }

    const tmdbIdByMovieId = new Map();
    const movieObjectIds = [];

    for (const movie of movies) {
        if (!movie?._id || !movie?.tmdbId) continue;
        tmdbIdByMovieId.set(movie._id.toString(), movie.tmdbId);
        movieObjectIds.push(movie._id);
    }

    if (movieObjectIds.length === 0) {
        return {};
    }

    const aggregatedRows = await reviewRepository.aggregateVerdictsByMovies(movieObjectIds);
    const rowsByTmdbId = new Map();

    for (const row of aggregatedRows) {
        const movieId = row?._id?.movieId?.toString();
        const verdict = row?._id?.verdict;
        const tmdbId = movieId ? tmdbIdByMovieId.get(movieId) : undefined;
        if (!tmdbId || !verdict) continue;

        if (!rowsByTmdbId.has(tmdbId)) {
            rowsByTmdbId.set(tmdbId, []);
        }
        rowsByTmdbId.get(tmdbId).push({ _id: verdict, count: row.count });
    }

    const verdicts = {};
    for (const [tmdbId, rows] of rowsByTmdbId.entries()) {
        verdicts[String(tmdbId)] = computeKagoraMeter(rows);
    }

    return verdicts;
};

export const getReviewsByUser = async (userId) => {
    const reviews = await reviewRepository.findByUser(userId);

    return reviews;
};

export const updateReview = async (userId, reviewId, { verdict, review }) => {
    const existingReview = await reviewRepository.findById(reviewId);

    if (!existingReview) {
        throw new AppError("Review not found", 404);
    }

    if (existingReview.userId.toString() !== userId.toString()) {
        throw new AppError("You can update only your review", 403);
    }

    const movie = await movieRepository.findById(existingReview.movieId);
    if (!movie) {
        throw new AppError("Movie not found", 404);
    }

    const movieDetails = await getMovieDetails(movie.tmdbId);
    const eligibility = evaluateMovieReleaseEligibility(movieDetails);

    if (!eligibility.eligible) {
        throw new AppError(getIneligibleReviewErrorMessage(eligibility), 403);
    }

    await movieRepository.syncReleaseMetadata(movie, movieDetails);

    return reviewRepository.update(reviewId, {
        verdict,
        review,
    });
};

export const deleteReview = async (userId, reviewId) => {
    const existingReview = await reviewRepository.findById(reviewId);

    if (!existingReview) {
        throw new AppError("Review not found", 404);
    }

    if (existingReview.userId.toString() !== userId.toString()) {
        throw new AppError("You can only delete your own review", 403);
    }

    await reviewRepository.remove(reviewId);

    return {
        message: "Review deleted successfully",
    };
};
