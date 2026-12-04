import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createMovieReview,
  deleteMovieReview,
  fetchBatchMovieVerdicts,
  fetchMovieReviews,
  updateMovieReview,
} from '@/features/reviews/api/reviews.api'
import type { ReviewPayload } from '@/features/reviews/types/review.types'
import { notify } from '@/lib/notifications'
import { queryKeys } from '@/lib/queryKeys'

export function useMovieReviews(tmdbId: number | undefined) {
  return useQuery({
    queryKey: queryKeys.reviews.byMovie(tmdbId ?? ''),
    queryFn: () => fetchMovieReviews(tmdbId!),
    enabled: typeof tmdbId === 'number' && Number.isInteger(tmdbId) && tmdbId > 0,
    staleTime: 2 * 60 * 1000,
  })
}

export function useBatchMovieVerdicts(tmdbIds: number[]) {
  const normalizedIds = useMemo(
    () =>
      Array.from(
        new Set(tmdbIds.filter((id) => Number.isInteger(id) && id > 0)),
      ).sort((a, b) => a - b),
    [tmdbIds],
  )

  return useQuery({
    queryKey: queryKeys.reviews.batch(normalizedIds),
    queryFn: () => fetchBatchMovieVerdicts(normalizedIds),
    enabled: normalizedIds.length > 0,
    staleTime: 2 * 60 * 1000,
    retry: false,
  })
}

export function useReviewMutations(tmdbId: number) {
  const queryClient = useQueryClient()

  const invalidateReviews = () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: queryKeys.reviews.byMovie(tmdbId),
      }),
      queryClient.invalidateQueries({
        queryKey: queryKeys.reviews.batchBase,
      }),
    ])

  const createReview = useMutation({
    mutationFn: (payload: ReviewPayload) => createMovieReview(tmdbId, payload),
    onSuccess: async () => {
      await invalidateReviews()
      notify.success('Your review has been published.')
    },
  })

  const updateReview = useMutation({
    mutationFn: ({
      reviewId,
      payload,
    }: {
      reviewId: string
      payload: ReviewPayload
    }) => updateMovieReview(reviewId, payload),
    onSuccess: async () => {
      await invalidateReviews()
      notify.success('Your review has been updated.')
    },
  })

  const deleteReview = useMutation({
    mutationFn: (reviewId: string) => deleteMovieReview(reviewId),
    onSuccess: async () => {
      await invalidateReviews()
      notify.success('Your review has been removed.')
    },
    onError: () => {
      notify.error('Could not delete your review right now. Please try again.')
    },
  })

  return {
    createReview,
    updateReview,
    deleteReview,
  }
}
