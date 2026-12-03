import { apiClient } from '@/lib/axios'
import type { ApiResponse } from '@/features/movies/types/movie.types'
import type {
  PeopleSearchResponse,
  PersonCreditsResponse,
  PersonDetails,
} from '@/features/people/types/person.types'

export async function searchPeople(
  query: string,
  page = 1,
): Promise<PeopleSearchResponse> {
  const response = await apiClient.get<ApiResponse<PeopleSearchResponse>>(
    '/people/search',
    {
      params: { query, page },
      requiresAuth: false,
    },
  )
  return response.data.data
}

export async function fetchPersonDetails(id: number): Promise<PersonDetails> {
  const response = await apiClient.get<ApiResponse<PersonDetails>>(`/people/${id}`, {
    requiresAuth: false,
  })
  return response.data.data
}

export async function fetchPersonCredits(
  id: number,
): Promise<PersonCreditsResponse> {
  const response = await apiClient.get<ApiResponse<PersonCreditsResponse>>(
    `/people/${id}/credits`,
    {
      requiresAuth: false,
    },
  )
  return response.data.data
}
