import { useQuery } from '@tanstack/react-query'
import { queryKeys } from '@/lib/queryKeys'
import {
  fetchMovieDetails,
  fetchMovieRecommendations,
  fetchPopularMovies,
  fetchTrendingMovies,
} from '@/features/movies/api/movies.api'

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

export function useMovieDetails(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.movies.detail(id ?? ''),
    queryFn: () => fetchMovieDetails(id!),
    enabled: typeof id === 'number' && id > 0,
    staleTime: 15 * 60 * 1000,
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
