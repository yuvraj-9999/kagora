export const REVIEW_VERDICTS = [
    "BRO_NEVER_AGAIN",
    "LOWKEY_GOOD",
    "CERTIFIED_BANGER",
    "ABSOLUTE_CINEMA",
];

export const VERDICT_WEIGHTS = {
    BRO_NEVER_AGAIN: 1,
    LOWKEY_GOOD: 2,
    CERTIFIED_BANGER: 3,
    ABSOLUTE_CINEMA: 4,
};

export const VERDICT_LABELS = {
    BRO_NEVER_AGAIN: "Bro, Never Again",
    LOWKEY_GOOD: "Lowkey Good",
    CERTIFIED_BANGER: "Certified Banger",
    ABSOLUTE_CINEMA: "Absolute Cinema",
};

export const MIN_OFFICIAL_REVIEWS = 5;

/**
 * Maps an aggregated weighted sum and review count to the overall verdict using
 * exact rational midpoint-upward comparisons:
 * - 1.00–1.49 => BRO_NEVER_AGAIN
 * - 1.50–2.49 => LOWKEY_GOOD
 * - 2.50–3.49 => CERTIFIED_BANGER
 * - 3.50–4.00 => ABSOLUTE_CINEMA
 */
export const calculateOverallVerdict = (weightedSum, totalReviews) => {
    if (!Number.isInteger(totalReviews) || totalReviews <= 0) {
        return null;
    }

    if (weightedSum * 2 >= totalReviews * 7) {
        return "ABSOLUTE_CINEMA";
    }
    if (weightedSum * 2 >= totalReviews * 5) {
        return "CERTIFIED_BANGER";
    }
    if (weightedSum * 2 >= totalReviews * 3) {
        return "LOWKEY_GOOD";
    }
    return "BRO_NEVER_AGAIN";
};

/**
 * Normalizes integer percentages using largest-remainder allocation so that
 * percentages always sum to 100 whenever totalReviews > 0.
 */
export const normalizeVerdictPercentages = (countsByVerdict, totalReviews) => {
    const percentages = Object.fromEntries(REVIEW_VERDICTS.map((v) => [v, 0]));

    if (!Number.isInteger(totalReviews) || totalReviews <= 0) {
        return percentages;
    }

    const remainders = REVIEW_VERDICTS.map((verdict, index) => {
        const count = countsByVerdict[verdict] ?? 0;
        const exact = (count * 100) / totalReviews;
        const floored = Math.floor(exact);
        percentages[verdict] = floored;

        return {
            verdict,
            index,
            count,
            remainder: exact - floored,
        };
    });

    const floorSum = REVIEW_VERDICTS.reduce((sum, v) => sum + percentages[v], 0);
    let remaining = 100 - floorSum;

    if (remaining > 0) {
        remainders.sort((a, b) => {
            if (b.remainder !== a.remainder) {
                return b.remainder - a.remainder;
            }
            if (b.count !== a.count) {
                return b.count - a.count;
            }
            return b.index - a.index;
        });

        for (let i = 0; i < remaining; i += 1) {
            percentages[remainders[i].verdict] += 1;
        }
    }

    return percentages;
};

/**
 * Computes the complete Kagora Dial summary from MongoDB $group rows
 * ({ _id: verdict, count }) or a verdict count map.
 */
export const computeKagoraMeter = (aggregatedRows = []) => {
    const counts = Object.fromEntries(REVIEW_VERDICTS.map((v) => [v, 0]));

    if (Array.isArray(aggregatedRows)) {
        for (const row of aggregatedRows) {
            const verdict = row?._id;
            const count = Number(row?.count ?? 0);
            if (Object.hasOwn(counts, verdict) && Number.isFinite(count) && count > 0) {
                counts[verdict] += Math.trunc(count);
            }
        }
    } else if (aggregatedRows && typeof aggregatedRows === "object") {
        for (const verdict of REVIEW_VERDICTS) {
            const count = Number(aggregatedRows[verdict] ?? 0);
            if (Number.isFinite(count) && count > 0) {
                counts[verdict] = Math.trunc(count);
            }
        }
    }

    let totalReviews = 0;
    let weightedSum = 0;

    for (const verdict of REVIEW_VERDICTS) {
        const count = counts[verdict];
        totalReviews += count;
        weightedSum += count * VERDICT_WEIGHTS[verdict];
    }

    const status =
        totalReviews === 0
            ? "UNRATED"
            : totalReviews < MIN_OFFICIAL_REVIEWS
              ? "PROVISIONAL"
              : "OFFICIAL";

    const overallVerdict = calculateOverallVerdict(weightedSum, totalReviews);
    const percentages = normalizeVerdictPercentages(counts, totalReviews);

    const distribution = Object.fromEntries(
        REVIEW_VERDICTS.map((verdict) => [
            verdict,
            {
                count: counts[verdict],
                percentage: percentages[verdict],
            },
        ])
    );

    return {
        status,
        overallVerdict,
        totalReviews,
        distribution,
    };
};

/**
 * Converts a legacy 1–10 numerical rating into the approved categorical verdict:
 * - 1–3 => BRO_NEVER_AGAIN
 * - 4–6 => LOWKEY_GOOD
 * - 7–8 => CERTIFIED_BANGER
 * - 9–10 => ABSOLUTE_CINEMA
 */
export const mapLegacyRatingToVerdict = (rating) => {
    const numeric = Number(rating);
    if (!Number.isFinite(numeric) || numeric < 1 || numeric > 10) {
        throw new Error(`Invalid legacy rating value: ${rating}`);
    }

    const rounded = Math.round(numeric);
    if (rounded <= 3) return "BRO_NEVER_AGAIN";
    if (rounded <= 6) return "LOWKEY_GOOD";
    if (rounded <= 8) return "CERTIFIED_BANGER";
    return "ABSOLUTE_CINEMA";
};
