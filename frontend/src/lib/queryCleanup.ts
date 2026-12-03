import type { QueryClient } from '@tanstack/react-query'
import { queryClient } from '@/lib/queryClient'

const PRIVATE_QUERY_ROOTS = [
  ['auth'],
  ['collections'],
  ['companion'],
] as const

/**
 * Cancel any in-flight private queries and remove user-specific cached data
 * while keeping public movie, people, and movie review caches intact.
 */
export async function clearPrivateQueries(client: QueryClient = queryClient): Promise<void> {
  await Promise.all(
    PRIVATE_QUERY_ROOTS.map((queryKey) => client.cancelQueries({ queryKey })),
  )

  for (const queryKey of PRIVATE_QUERY_ROOTS) {
    client.removeQueries({ queryKey })
  }
}
