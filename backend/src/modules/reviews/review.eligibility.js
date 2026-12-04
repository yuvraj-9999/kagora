export const QUALIFYING_TMDB_RELEASE_TYPES = new Set([2, 3, 4, 5, 6]);

export const ELIGIBILITY_REASONS = {
    ELIGIBLE: "ELIGIBLE",
    UPCOMING: "UPCOMING",
    CANCELLED: "CANCELLED",
    RELEASE_DATE_UNAVAILABLE: "RELEASE_DATE_UNAVAILABLE",
};

const ISO_DATE_PREFIX_PATTERN =
    /^(\d{4})-(\d{2})-(\d{2})(?:$|T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})?$)/;

const KOLKATA_DATE_FORMATTER = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
});

/**
 * Validates and extracts a strict YYYY-MM-DD calendar date from a TMDB
 * date-only string or ISO-8601 release timestamp, without timezone shifting.
 */
export const parseValidCalendarDate = (rawValue) => {
    if (typeof rawValue !== "string") {
        return null;
    }

    const trimmed = rawValue.trim();
    const match = ISO_DATE_PREFIX_PATTERN.exec(trimmed);
    if (!match) {
        return null;
    }

    const year = Number(match[1]);
    const month = Number(match[2]);
    const day = Number(match[3]);

    if (year < 1850 || year > 9999) {
        return null;
    }

    const utcDate = new Date(Date.UTC(year, month - 1, day));
    if (
        utcDate.getUTCFullYear() !== year ||
        utcDate.getUTCMonth() !== month - 1 ||
        utcDate.getUTCDate() !== day
    ) {
        return null;
    }

    return `${match[1]}-${match[2]}-${match[3]}`;
};

/**
 * Returns the current calendar date in Asia/Kolkata as YYYY-MM-DD.
 */
export const getCurrentKolkataDate = (now = new Date()) => {
    const reference = now instanceof Date ? now : new Date(now);
    if (Number.isNaN(reference.getTime())) {
        throw new Error("Invalid reference date provided for eligibility check.");
    }

    // en-CA formats reliably as YYYY-MM-DD, with formatToParts fallback safety.
    const parts = KOLKATA_DATE_FORMATTER.formatToParts(reference);
    const year = parts.find((part) => part.type === "year")?.value;
    const month = parts.find((part) => part.type === "month")?.value;
    const day = parts.find((part) => part.type === "day")?.value;

    if (!year || !month || !day) {
        throw new Error("Unable to resolve Asia/Kolkata calendar date.");
    }

    return `${year}-${month}-${day}`;
};

const isCancelledMovieStatus = (status) => {
    if (typeof status !== "string") {
        return false;
    }
    const normalized = status.trim().toLowerCase();
    return normalized === "canceled" || normalized === "cancelled";
};

/**
 * Extracts the earliest valid YYYY-MM-DD release date across all countries
 * and qualifying TMDB release types (2: Theatrical limited, 3: Theatrical,
 * 4: Digital, 5: Physical, 6: TV). Excludes festival premieres (type 1).
 */
export const extractEarliestQualifyingReleaseDate = (movieDetails) => {
    const countryResults =
        movieDetails?.releaseDates ??
        movieDetails?.release_dates?.results;

    if (!Array.isArray(countryResults) || countryResults.length === 0) {
        return null;
    }

    let earliestDate = null;

    for (const countryEntry of countryResults) {
        if (!countryEntry || typeof countryEntry !== "object") {
            continue;
        }

        const releases = countryEntry.release_dates;
        if (!Array.isArray(releases)) {
            continue;
        }

        for (const releaseEntry of releases) {
            if (!releaseEntry || typeof releaseEntry !== "object") {
                continue;
            }

            const releaseType = Number(releaseEntry.type);
            if (!QUALIFYING_TMDB_RELEASE_TYPES.has(releaseType)) {
                continue;
            }

            const parsedDate = parseValidCalendarDate(releaseEntry.release_date);
            if (!parsedDate) {
                continue;
            }

            if (earliestDate === null || parsedDate < earliestDate) {
                earliestDate = parsedDate;
            }
        }
    }

    return earliestDate;
};

/**
 * Evaluates whether a movie is eligible for community reviews at `now`
 * using the Asia/Kolkata calendar-date boundary. Fails closed on missing,
 * malformed, upcoming, or cancelled release metadata.
 */
export const evaluateMovieReleaseEligibility = (movieDetails, now = new Date()) => {
    if (!movieDetails || typeof movieDetails !== "object") {
        return {
            eligible: false,
            reason: ELIGIBILITY_REASONS.RELEASE_DATE_UNAVAILABLE,
            releaseDate: null,
        };
    }

    if (isCancelledMovieStatus(movieDetails.status)) {
        return {
            eligible: false,
            reason: ELIGIBILITY_REASONS.CANCELLED,
            releaseDate: null,
        };
    }

    const qualifyingReleaseDate = extractEarliestQualifyingReleaseDate(movieDetails);
    if (!qualifyingReleaseDate) {
        return {
            eligible: false,
            reason: ELIGIBILITY_REASONS.RELEASE_DATE_UNAVAILABLE,
            releaseDate: null,
        };
    }

    const todayKolkata = getCurrentKolkataDate(now);

    if (qualifyingReleaseDate <= todayKolkata) {
        return {
            eligible: true,
            reason: ELIGIBILITY_REASONS.ELIGIBLE,
            releaseDate: qualifyingReleaseDate,
        };
    }

    return {
        eligible: false,
        reason: ELIGIBILITY_REASONS.UPCOMING,
        releaseDate: qualifyingReleaseDate,
    };
};

export const getIneligibleReviewErrorMessage = (eligibility) => {
    switch (eligibility?.reason) {
        case ELIGIBILITY_REASONS.CANCELLED:
            return "Reviews are unavailable because this release was cancelled.";
        case ELIGIBILITY_REASONS.UPCOMING:
            return eligibility.releaseDate
                ? `Reviews open on ${eligibility.releaseDate} once the film is officially released.`
                : "Reviews open once the film is officially released.";
        case ELIGIBILITY_REASONS.RELEASE_DATE_UNAVAILABLE:
        default:
            return "Reviews are unavailable until an official public release date is confirmed.";
    }
};
