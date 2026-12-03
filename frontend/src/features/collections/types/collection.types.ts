import type { MovieSummary } from '@/features/movies/types/movie.types'

export type CollectionTab = 'all' | 'favorites' | 'watchlist'

export type CollectionSort =
  | 'recent'
  | 'title'
  | 'rating'
  | 'release-desc'
  | 'release-asc'

export interface CombinedCollectionItem {
  movie: MovieSummary
  inFavorites: boolean
  inWatchlist: boolean
}
