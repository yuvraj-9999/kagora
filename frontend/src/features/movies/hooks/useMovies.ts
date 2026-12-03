import axios from 'axios'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import {
  fetchMovieDetails,
  fetchMovieRecommendations,
  fetchPopularMovies,
  fetchTrendingMovies,
  searchMovies,
} from '@/features/movies/api/movies.api'
import type { CatalogueFeed } from '@/features/movies/types/movie.types'

export function useTrendingMovies(page = 1) {
  return useQuery({
    queryKey: queryKeys.movies.trending(page),
    queryFn: () => fetchTrendingMovies(page),
    staleTime: 5 * 60 * 1000,
  })
}

export function usePopularMovies(page = 1) {
  return useQuery({
    queryKey: queryKeys.movies.popular(page),
    queryFn: () => fetchPopularMovies(page),
    staleTime: 10 * 60 * 1000,
  })
}

export function useCatalogueMovies({
  feed,
  query,
  page,
}: {
  feed: CatalogueFeed
  query: string
  page: number
}) {
  const trimmedQuery = query.trim()
  const isSearchMode = trimmedQuery.length > 0

  return useQuery({
    queryKey: isSearchMode
      ? queryKeys.movies.search(trimmedQuery, page)
      : feed === 'trending'
        ? queryKeys.movies.trending(page)
        : queryKeys.movies.popular(page),
    queryFn: () => {
      if (isSearchMode) {
        return searchMovies(trimmedQuery, page)
      }
      return feed === 'trending'
        ? fetchTrendingMovies(page)
        : fetchPopularMovies(page)
    },
    placeholderData: keepPreviousData,
    staleTime: isSearchMode ? 3 * 60 * 1000 : 5 * 60 * 1000,
  })
}

export function useMovieDetails(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.movies.detail(id ?? ''),
    queryFn: () => fetchMovieDetails(id!),
    enabled: typeof id === 'number' && id > 0,
    staleTime: 15 * 60 * 1000,
    retry: (failureCount, error) => {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return false
      }
      return failureCount < 1
    },
  })
}

export function useMovieRecommendations(id: number | undefined, page = 1) {
  return useQuery({
    queryKey: queryKeys.movies.recommendations(id ?? '', page),
    queryFn: () => fetchMovieRecommendations(id!, page),
    enabled: typeof id === 'number' && id > 0,
    staleTime: 15 * 60 * 1000,
  })
}
