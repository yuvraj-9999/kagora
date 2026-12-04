import { apiClient } from '@/lib/axios'
import type { ApiResponse } from '@/features/movies/types/movie.types'
import { EMPTY_KAGORA_METER } from '@/features/reviews/constants/verdicts'
import type {
  MovieReview,
  MovieReviewsPayload,
  ReviewPayload,
} from '@/features/reviews/types/review.types'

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
    }
  }

  return {
    reviews: Array.isArray(payload?.reviews) ? payload.reviews : [],
    kagoraMeter: payload?.kagoraMeter ?? EMPTY_KAGORA_METER,
  }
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
