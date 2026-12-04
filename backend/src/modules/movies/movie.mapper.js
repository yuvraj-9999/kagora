import { getImageUrl } from "../../shared/utils/image.js";
import { parseValidCalendarDate } from "../reviews/review.eligibility.js";

const extractReleaseYear = (rawDate) => {
    const valid = parseValidCalendarDate(rawDate);
    return valid ? Number(valid.slice(0, 4)) : null;
};

const mapMovieCard = (movie) => {
    return {
        tmdbId: movie.id,

        title: movie.title,

        originalTitle: movie.original_title,

        overview: movie.overview,

        releaseDate: movie.release_date,

        releaseYear: extractReleaseYear(movie.release_date),

        rating: movie.vote_average,

        posterUrl: getImageUrl(movie.poster_path),

        backdropUrl: getImageUrl(movie.backdrop_path),

        language: movie.original_language,
    }
};

export const mapMovieList = (response) => {
    return {
        page: response.page,

        totalPages: response.total_pages,

        totalResults: response.total_results,

        movies: response.results.map(mapMovieCard),

    };
}


export const mapMovieSearch = (response) => {
    return mapMovieList(response);
};


const mapCrewMember = (member) => ({
    id: member.id,
    name: member.name,
    profileUrl: getImageUrl(member.profile_path),
});

const getCrewByJobs = (crew, jobs) => {
    return crew
        .filter((member) => jobs.includes(member.job))
        .map(mapCrewMember);
};

const mapCastMember = (actor) => ({
    id: actor.id,
    name: actor.name,
    character: actor.character,
    profileUrl: getImageUrl(actor.profile_path),
});

const mapReleaseDates = (releaseDatesPayload) => {
    const results = releaseDatesPayload?.results;
    if (!Array.isArray(results)) {
        return [];
    }

    return results
        .filter((country) => country && typeof country === "object")
        .map((country) => ({
            iso_3166_1: typeof country.iso_3166_1 === "string" ? country.iso_3166_1 : "",
            release_dates: Array.isArray(country.release_dates)
                ? country.release_dates
                      .filter((entry) => entry && typeof entry === "object")
                      .map((entry) => ({
                          type: Number(entry.type),
                          release_date:
                              typeof entry.release_date === "string"
                                  ? entry.release_date
                                  : "",
                      }))
                : [],
        }));
};

export const mapMovieDetails = (movie) => {

    const directors = getCrewByJobs(movie.credits.crew, ["Director"]);

    const writers = getCrewByJobs(movie.credits.crew, ["Writer", "Screenplay"]);

    const cast = movie.credits.cast.slice(0, 10).map(mapCastMember);

    return {
       ...mapMovieCard(movie),

    tagline: movie.tagline,

    runtime: movie.runtime,

    status: movie.status,

    homepage: movie.homepage,

    imdbId: movie.imdb_id,

    releaseDates: mapReleaseDates(movie.release_dates),

    credits: {
        directors,
        writers,
        cast,
    }
    };
};

