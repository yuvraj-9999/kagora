export const queryKeys = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  movies: {
    all: ['movies'] as const,
    trending: (page = 1) => ['movies', 'trending', page] as const,
    popular: (page = 1) => ['movies', 'popular', page] as const,
    search: (query: string, page = 1) => ['movies', 'search', query, page] as const,
    detail: (id: number | string) => ['movies', 'detail', String(id)] as const,
    recommendations: (id: number | string, page = 1) =>
      ['movies', 'recommendations', String(id), page] as const,
  },
  people: {
    all: ['people'] as const,
    search: (query: string, page = 1) => ['people', 'search', query, page] as const,
    detail: (id: number | string) => ['people', 'detail', String(id)] as const,
    credits: (id: number | string) => ['people', 'credits', String(id)] as const,
  },
  collections: {
    favorites: ['collections', 'favorites'] as const,
    favoriteStatus: (tmdbId: number | string) =>
      ['collections', 'favorites', 'status', String(tmdbId)] as const,
    watchlist: ['collections', 'watchlist'] as const,
    watchlistStatus: (tmdbId: number | string) =>
      ['collections', 'watchlist', 'status', String(tmdbId)] as const,
  },
  reviews: {
    byMovie: (tmdbId: number | string) => ['reviews', 'movie', String(tmdbId)] as const,
    batchBase: ['reviews', 'batch'] as const,
    batch: (tmdbIds: number[]) =>
      [
        'reviews',
        'batch',
        [...new Set(tmdbIds)].sort((a, b) => a - b).join(','),
      ] as const,
  },
  companion: {
    conversations: ['companion', 'conversations'] as const,
    conversation: (id: string) => ['companion', 'conversation', id] as const,
  },
} as const
