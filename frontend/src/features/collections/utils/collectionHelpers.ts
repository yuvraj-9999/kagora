import type { CollectionSort } from '@/features/collections/types/collection.types'
import type { MovieSummary } from '@/features/movies/types/movie.types'

/**
 * Removes duplicate entries inside a single collection while preserving backend order.
 */
export function deduplicateMovies(movies: MovieSummary[]): MovieSummary[] {
  const seen = new Set<number>()
  return movies.filter((movie) => {
    if (!movie.tmdbId || seen.has(movie.tmdbId)) return false
    seen.add(movie.tmdbId)
    return true
  })
}

/**
 * Counts distinct saved films across both shelves without double-counting overlaps.
 */
export function countDistinctArchivedFilms(
  favorites: MovieSummary[],
  watchlist: MovieSummary[],
): number {
  const ids = new Set<number>()
  for (const movie of favorites) {
    if (movie.tmdbId) ids.add(movie.tmdbId)
  }
  for (const movie of watchlist) {
    if (movie.tmdbId) ids.add(movie.tmdbId)
  }
  return ids.size
}

function getReleaseTimestamp(movie: MovieSummary): number | null {
  if (movie.releaseDate) {
    const parsed = Date.parse(movie.releaseDate)
    if (!Number.isNaN(parsed)) return parsed
  }
  if (typeof movie.releaseYear === 'number' && movie.releaseYear > 0) {
    return Date.UTC(movie.releaseYear, 0, 1)
  }
  return null
}

/**
 * Filters a shelf's movies by title and applies the selected archive sort order.
 */
export function filterAndSortShelfMovies(
  movies: MovieSummary[],
  searchQuery: string,
  sort: CollectionSort,
): MovieSummary[] {
  const query = searchQuery.trim().toLowerCase()
  const filtered = query
    ? movies.filter((movie) => {
        const title = movie.title.toLowerCase()
        const original = movie.originalTitle?.toLowerCase() ?? ''
        return title.includes(query) || original.includes(query)
      })
    : movies

  if (sort === 'recent') {
    return filtered
  }

  return [...filtered].sort((a, b) => {
    if (sort === 'title') {
      return a.title.localeCompare(b.title, undefined, {
        sensitivity: 'base',
      })
    }

    if (sort === 'rating') {
      const ratingDiff = (b.rating ?? 0) - (a.rating ?? 0)
      if (ratingDiff !== 0) return ratingDiff
      return a.title.localeCompare(b.title, undefined, {
        sensitivity: 'base',
      })
    }

    const timeA = getReleaseTimestamp(a)
    const timeB = getReleaseTimestamp(b)

    if (timeA === null && timeB === null) {
      return a.title.localeCompare(b.title, undefined, {
        sensitivity: 'base',
      })
    }
    if (timeA === null) return 1
    if (timeB === null) return -1

    return sort === 'release-asc' ? timeA - timeB : timeB - timeA
  })
}
