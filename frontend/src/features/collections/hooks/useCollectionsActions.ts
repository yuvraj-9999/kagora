import { useMemo, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  fetchFavorites,
  fetchWatchlist,
  toggleFavoriteRequest,
  toggleWatchlistRequest,
} from '@/features/collections/api/collections.api'
import type { MovieSummary } from '@/features/movies/types/movie.types'
import { notify } from '@/lib/notifications'
import { queryKeys } from '@/lib/queryKeys'

export function useFavoritesCollection() {
  const isAuthenticated = useAuthStore((state) => state.status === 'authenticated')

  return useQuery({
    queryKey: queryKeys.collections.favorites,
    queryFn: fetchFavorites,
    enabled: isAuthenticated,
    staleTime: 2 * 60 * 1000,
  })
}

export function useWatchlistCollection() {
  const isAuthenticated = useAuthStore((state) => state.status === 'authenticated')

  return useQuery({
    queryKey: queryKeys.collections.watchlist,
    queryFn: fetchWatchlist,
    enabled: isAuthenticated,
    staleTime: 2 * 60 * 1000,
  })
}

export function useMovieCollectionsActions() {
  const queryClient = useQueryClient()
  const favoritesQuery = useFavoritesCollection()
  const watchlistQuery = useWatchlistCollection()

  const [pendingFavoriteIds, setPendingFavoriteIds] = useState<Set<number>>(
    () => new Set(),
  )
  const [pendingWatchlistIds, setPendingWatchlistIds] = useState<Set<number>>(
    () => new Set(),
  )

  const inFlightFavoritesRef = useRef<Set<number>>(new Set())
  const inFlightWatchlistRef = useRef<Set<number>>(new Set())

  const favoritedIds = useMemo(
    () => new Set((favoritesQuery.data ?? []).map((movie) => movie.tmdbId)),
    [favoritesQuery.data],
  )

  const watchlistedIds = useMemo(
    () => new Set((watchlistQuery.data ?? []).map((movie) => movie.tmdbId)),
    [watchlistQuery.data],
  )

  const favoriteMutation = useMutation({
    mutationFn: (tmdbId: number) => toggleFavoriteRequest(tmdbId),
    onSuccess: async (result, tmdbId) => {
      if (!result.favorited) {
        queryClient.setQueryData<MovieSummary[]>(
          queryKeys.collections.favorites,
          (current) =>
            current ? current.filter((item) => item.tmdbId !== tmdbId) : current,
        )
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.collections.favorites }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.collections.favoriteStatus(tmdbId),
        }),
      ])
      notify.success(
        result.favorited
          ? 'Added to your favourites.'
          : 'Removed from your favourites.',
      )
    },
    onError: () => {
      notify.error('Could not update your favourites right now. Please try again.')
    },
  })

  const watchlistMutation = useMutation({
    mutationFn: (tmdbId: number) => toggleWatchlistRequest(tmdbId),
    onSuccess: async (result, tmdbId) => {
      if (!result.watchlisted) {
        queryClient.setQueryData<MovieSummary[]>(
          queryKeys.collections.watchlist,
          (current) =>
            current ? current.filter((item) => item.tmdbId !== tmdbId) : current,
        )
      }
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.collections.watchlist }),
        queryClient.invalidateQueries({
          queryKey: queryKeys.collections.watchlistStatus(tmdbId),
        }),
      ])
      notify.success(
        result.watchlisted
          ? 'Added to your watchlist.'
          : 'Removed from your watchlist.',
      )
    },
    onError: () => {
      notify.error('Could not update your watchlist right now. Please try again.')
    },
  })

  const toggleFavorite = async (tmdbId: number) => {
    if (inFlightFavoritesRef.current.has(tmdbId)) return

    inFlightFavoritesRef.current.add(tmdbId)
    setPendingFavoriteIds((prev) => new Set(prev).add(tmdbId))

    try {
      await favoriteMutation.mutateAsync(tmdbId)
    } catch {
      // Error feedback is handled by favoriteMutation.onError.
    } finally {
      inFlightFavoritesRef.current.delete(tmdbId)
      setPendingFavoriteIds((prev) => {
        const next = new Set(prev)
        next.delete(tmdbId)
        return next
      })
    }
  }

  const toggleWatchlist = async (tmdbId: number) => {
    if (inFlightWatchlistRef.current.has(tmdbId)) return

    inFlightWatchlistRef.current.add(tmdbId)
    setPendingWatchlistIds((prev) => new Set(prev).add(tmdbId))

    try {
      await watchlistMutation.mutateAsync(tmdbId)
    } catch {
      // Error feedback is handled by watchlistMutation.onError.
    } finally {
      inFlightWatchlistRef.current.delete(tmdbId)
      setPendingWatchlistIds((prev) => {
        const next = new Set(prev)
        next.delete(tmdbId)
        return next
      })
    }
  }

  const removeFavorite = async (tmdbId: number) => {
    if (!favoritedIds.has(tmdbId)) return
    await toggleFavorite(tmdbId)
  }

  const removeWatchlist = async (tmdbId: number) => {
    if (!watchlistedIds.has(tmdbId)) return
    await toggleWatchlist(tmdbId)
  }

  return {
    favoritedIds,
    watchlistedIds,
    pendingFavoriteIds,
    pendingWatchlistIds,
    favoritesLoaded: favoritesQuery.isSuccess,
    watchlistLoaded: watchlistQuery.isSuccess,
    isCollectionsError: favoritesQuery.isError || watchlistQuery.isError,
    refetchCollections: () => {
      void favoritesQuery.refetch()
      void watchlistQuery.refetch()
    },
    toggleFavorite,
    toggleWatchlist,
    removeFavorite,
    removeWatchlist,
  }
}
