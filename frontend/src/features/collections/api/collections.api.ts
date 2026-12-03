import { apiClient } from '@/lib/axios'
import type { ApiResponse, MovieSummary } from '@/features/movies/types/movie.types'

export interface ToggleFavoriteResponse {
  favorited: boolean
  message: string
}

export interface ToggleWatchlistResponse {
  watchlisted: boolean
  message: string
}

function isValidMovieItem(item: unknown): item is MovieSummary {
  return (
    typeof item === 'object' &&
    item !== null &&
    'tmdbId' in item &&
    typeof (item as MovieSummary).tmdbId === 'number'
  )
}

export async function fetchFavorites(): Promise<MovieSummary[]> {
  const response = await apiClient.get<ApiResponse<MovieSummary[]>>('/favorites', {
    requiresAuth: true,
  })
  const list = Array.isArray(response.data.data) ? response.data.data : []
  return list.filter(isValidMovieItem)
}

export async function toggleFavoriteRequest(
  tmdbId: number,
): Promise<ToggleFavoriteResponse> {
  const response = await apiClient.post<ApiResponse<{ favorited: boolean }>>(
    `/favorites/${tmdbId}`,
    undefined,
    {
      requiresAuth: true,
    },
  )
  return {
    favorited: Boolean(response.data.data?.favorited),
    message: response.data.message ?? '',
  }
}

export async function fetchWatchlist(): Promise<MovieSummary[]> {
  const response = await apiClient.get<ApiResponse<MovieSummary[]>>('/watchlists', {
    requiresAuth: true,
  })
  const list = Array.isArray(response.data.data) ? response.data.data : []
  return list.filter(isValidMovieItem)
}

export async function toggleWatchlistRequest(
  tmdbId: number,
): Promise<ToggleWatchlistResponse> {
  const response = await apiClient.post<ApiResponse<{ watchlisted: boolean }>>(
    `/watchlists/${tmdbId}`,
    undefined,
    {
      requiresAuth: true,
    },
  )
  return {
    watchlisted: Boolean(response.data.data?.watchlisted),
    message: response.data.message ?? '',
  }
}
