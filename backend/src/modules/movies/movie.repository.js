import { Movie } from "./movie.model.js";

export const findById = async (id) => {
    return Movie.findById(id);
};

export const findByTmdbId = async (tmdbId) => {
    return Movie.findOne({ tmdbId });
};

export const findByTmdbIds = async (tmdbIds) => {
    return Movie.find(
        { tmdbId: { $in: tmdbIds } },
        { _id: 1, tmdbId: 1 }
    ).lean();
};

export const create = async (movieData) => {
    return Movie.create(movieData);
};

export const findOrCreate = async (movieData) => {
    const existingMovie = await findByTmdbId(movieData.tmdbId);

    if(existingMovie){
        return existingMovie;
    }

    return create(movieData);
};

/**
 * Narrowly syncs volatile TMDB release fields onto an existing Movie document
 * only when they differ from current persisted values.
 */
export const syncReleaseMetadata = async (movieDoc, movieDetails) => {
    if (!movieDoc || !movieDetails) {
        return movieDoc;
    }

    const nextReleaseDate = movieDetails.releaseDate ?? null;
    const nextReleaseYear = movieDetails.releaseYear ?? null;
    const nextStatus = movieDetails.status ?? null;

    if (
        movieDoc.releaseDate === nextReleaseDate &&
        movieDoc.releaseYear === nextReleaseYear &&
        movieDoc.status === nextStatus
    ) {
        return movieDoc;
    }

    return Movie.findByIdAndUpdate(
        movieDoc._id,
        {
            releaseDate: nextReleaseDate,
            releaseYear: nextReleaseYear,
            status: nextStatus,
        },
        { new: true }
    );
};
