import { apiClient } from '@/lib/axios'
import type {
  ApiResponse,
  MovieDetails,
  MovieListResponse,
} from '@/features/movies/types/movie.types'

export async function fetchTrendingMovies(page = 1): Promise<MovieListResponse> {
  const response = await apiClient.get<ApiResponse<MovieListResponse>>('/movies/trending', {
    params: { page },
  })
  return response.data.data
}

export async function fetchPopularMovies(page = 1): Promise<MovieListResponse> {
  const response = await apiClient.get<ApiResponse<MovieListResponse>>('/movies/popular', {
    params: { page },
  })
  return response.data.data
}

export async function fetchMovieDetails(id: number): Promise<MovieDetails> {
  const response = await apiClient.get<ApiResponse<MovieDetails>>(`/movies/${id}`)
  return response.data.data
}

export async function fetchMovieRecommendations(
  id: number,
  page = 1,
): Promise<MovieListResponse> {
  const response = await apiClient.get<ApiResponse<MovieListResponse>>(
    `/movies/${id}/recommendations`,
    { params: { page } },
  )
  return response.data.data
}
