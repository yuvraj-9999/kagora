import { apiClient } from '@/lib/axios'
import type { ApiResponse } from '@/features/movies/types/movie.types'
import { EMPTY_KAGORA_METER } from '@/features/reviews/constants/verdicts'
import { DEFAULT_INELIGIBLE_ELIGIBILITY } from '@/features/reviews/utils/reviewEligibility'
import type {
  KagoraMeterSummary,
  MovieReview,
  MovieReviewsPayload,
  ReviewEligibility,
  ReviewPayload,
} from '@/features/reviews/types/review.types'

export type BatchMovieVerdictsMap = Record<string, KagoraMeterSummary>

function normalizeEligibility(raw: unknown): ReviewEligibility {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_INELIGIBLE_ELIGIBILITY
  }

  const candidate = raw as Partial<ReviewEligibility>
  return {
    eligible: Boolean(candidate.eligible),
    reason:
      candidate.reason === 'ELIGIBLE' ||
      candidate.reason === 'UPCOMING' ||
      candidate.reason === 'CANCELLED' ||
      candidate.reason === 'RELEASE_DATE_UNAVAILABLE'
        ? candidate.reason
        : 'RELEASE_DATE_UNAVAILABLE',
    releaseDate:
      typeof candidate.releaseDate === 'string' ? candidate.releaseDate : null,
  }
}

export async function fetchMovieReviews(
  tmdbId: number,
): Promise<MovieReviewsPayload> {
  const response = await apiClient.get<ApiResponse<MovieReviewsPayload>>(
    `/reviews/movie/${tmdbId}`,
    {
      requiresAuth: false,
    },
  )

  const payload = response.data.data
  if (Array.isArray(payload)) {
    return {
      reviews: payload,
      kagoraMeter: EMPTY_KAGORA_METER,
      eligibility: DEFAULT_INELIGIBLE_ELIGIBILITY,
    }
  }

  return {
    reviews: Array.isArray(payload?.reviews) ? payload.reviews : [],
    kagoraMeter: payload?.kagoraMeter ?? EMPTY_KAGORA_METER,
    eligibility: normalizeEligibility(payload?.eligibility),
  }
}

export async function fetchBatchMovieVerdicts(
  tmdbIds: number[],
): Promise<BatchMovieVerdictsMap> {
  const uniqueIds = Array.from(
    new Set(tmdbIds.filter((id) => Number.isInteger(id) && id > 0)),
  )
  if (uniqueIds.length === 0) {
    return {}
  }

  const response = await apiClient.get<ApiResponse<BatchMovieVerdictsMap>>(
    '/reviews/movies/verdicts',
    {
      params: { tmdbIds: uniqueIds.join(',') },
      requiresAuth: false,
    },
  )

  return response.data.data && typeof response.data.data === 'object'
    ? response.data.data
    : {}
}

export async function createMovieReview(
  tmdbId: number,
  payload: ReviewPayload,
): Promise<MovieReview> {
  const response = await apiClient.post<ApiResponse<MovieReview>>(
    `/reviews/${tmdbId}`,
    payload,
    {
      requiresAuth: true,
    },
  )
  return response.data.data
}

export async function updateMovieReview(
  reviewId: string,
  payload: ReviewPayload,
): Promise<MovieReview> {
  const response = await apiClient.patch<ApiResponse<MovieReview>>(
    `/reviews/${reviewId}`,
    payload,
    {
      requiresAuth: true,
    },
  )
  return response.data.data
}

export async function deleteMovieReview(
  reviewId: string,
): Promise<{ message: string }> {
  const response = await apiClient.delete<{ success: boolean; message: string }>(
    `/reviews/${reviewId}`,
    {
      requiresAuth: true,
    },
  )
  return { message: response.data.message }
}
