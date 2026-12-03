import axios from 'axios'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import {
  fetchPersonCredits,
  fetchPersonDetails,
  searchPeople,
} from '@/features/people/api/people.api'
import { queryKeys } from '@/lib/queryKeys'

function shouldRetryRequest(failureCount: number, error: unknown): boolean {
  if (axios.isAxiosError(error) && error.response?.status === 404) {
    return false
  }
  return failureCount < 1
}

export function useSearchPeople(query: string, page = 1) {
  const trimmed = query.trim()

  return useQuery({
    queryKey: queryKeys.people.search(trimmed, page),
    queryFn: () => searchPeople(trimmed, page),
    enabled: trimmed.length > 0,
    placeholderData: keepPreviousData,
    staleTime: 5 * 60 * 1000,
    retry: shouldRetryRequest,
  })
}

export function usePersonDetails(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.people.detail(id ?? ''),
    queryFn: () => fetchPersonDetails(id!),
    enabled: typeof id === 'number' && Number.isInteger(id) && id > 0,
    staleTime: 15 * 60 * 1000,
    retry: shouldRetryRequest,
  })
}

export function usePersonCredits(id: number | undefined) {
  return useQuery({
    queryKey: queryKeys.people.credits(id ?? ''),
    queryFn: () => fetchPersonCredits(id!),
    enabled: typeof id === 'number' && Number.isInteger(id) && id > 0,
    staleTime: 15 * 60 * 1000,
    retry: shouldRetryRequest,
  })
}
