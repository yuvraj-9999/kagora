import { useMemo, useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { LinkButton } from '@/components/ui/Button'
import { SectionRule } from '@/components/ui/SectionRule'
import { StateFeedback } from '@/components/ui/StateFeedback'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  CollectionMovieCard,
  CollectionMovieSkeleton,
} from '@/features/collections/components/CollectionMovieCard'
import { CollectionsToolbar } from '@/features/collections/components/CollectionsToolbar'
import {
  useFavoritesCollection,
  useMovieCollectionsActions,
  useWatchlistCollection,
} from '@/features/collections/hooks/useCollectionsActions'
import type {
  CollectionSort,
  CollectionTab,
  CombinedCollectionItem,
} from '@/features/collections/types/collection.types'
import type { MovieSummary } from '@/features/movies/types/movie.types'

function parseTabParam(rawTab: string | null): {
  tab: CollectionTab
  isInvalid: boolean
} {
  if (!rawTab) return { tab: 'all', isInvalid: false }
  if (rawTab === 'all' || rawTab === 'favorites' || rawTab === 'watchlist') {
    return { tab: rawTab, isInvalid: false }
  }
  return { tab: 'all', isInvalid: true }
}

function deduplicateMovies(movies: MovieSummary[]): MovieSummary[] {
  const seen = new Set<number>()
  return movies.filter((movie) => {
    if (!movie.tmdbId || seen.has(movie.tmdbId)) return false
    seen.add(movie.tmdbId)
    return true
  })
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

function sortCollectionItems(
  items: CombinedCollectionItem[],
  sort: CollectionSort,
): CombinedCollectionItem[] {
  if (sort === 'recent') {
    return items
  }

  return [...items].sort((a, b) => {
    if (sort === 'title') {
      return a.movie.title.localeCompare(b.movie.title, undefined, {
        sensitivity: 'base',
      })
    }

    if (sort === 'rating') {
      const ratingDiff = (b.movie.rating ?? 0) - (a.movie.rating ?? 0)
      if (ratingDiff !== 0) return ratingDiff
      return a.movie.title.localeCompare(b.movie.title, undefined, {
        sensitivity: 'base',
      })
    }

    const timeA = getReleaseTimestamp(a.movie)
    const timeB = getReleaseTimestamp(b.movie)

    if (timeA === null && timeB === null) {
      return a.movie.title.localeCompare(b.movie.title, undefined, {
        sensitivity: 'base',
      })
    }
    if (timeA === null) return 1
    if (timeB === null) return -1

    return sort === 'release-asc' ? timeA - timeB : timeB - timeA
  })
}

export function CollectionsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const currentUser = useAuthStore((state) => state.user)

  const favoritesQuery = useFavoritesCollection()
  const watchlistQuery = useWatchlistCollection()
  const {
    pendingFavoriteIds,
    pendingWatchlistIds,
    removeFavorite,
    removeWatchlist,
  } = useMovieCollectionsActions()

  const { tab: activeTab, isInvalid: hasInvalidTab } = parseTabParam(
    searchParams.get('tab'),
  )

  const [searchByTab, setSearchByTab] = useState<Record<CollectionTab, string>>({
    all: '',
    favorites: '',
    watchlist: '',
  })
  const [sortByTab, setSortByTab] = useState<Record<CollectionTab, CollectionSort>>({
    all: 'title',
    favorites: 'recent',
    watchlist: 'recent',
  })

  const favoritesList = useMemo(
    () => deduplicateMovies(favoritesQuery.data ?? []),
    [favoritesQuery.data],
  )
  const watchlistItems = useMemo(
    () => deduplicateMovies(watchlistQuery.data ?? []),
    [watchlistQuery.data],
  )

  const combinedItems = useMemo<CombinedCollectionItem[]>(() => {
    const map = new Map<number, CombinedCollectionItem>()

    for (const movie of favoritesList) {
      map.set(movie.tmdbId, {
        movie,
        inFavorites: true,
        inWatchlist: false,
      })
    }

    for (const movie of watchlistItems) {
      const existing = map.get(movie.tmdbId)
      if (existing) {
        existing.inWatchlist = true
      } else {
        map.set(movie.tmdbId, {
          movie,
          inFavorites: false,
          inWatchlist: true,
        })
      }
    }

    return Array.from(map.values())
  }, [favoritesList, watchlistItems])

  const favoriteEntries = useMemo<CombinedCollectionItem[]>(
    () =>
      favoritesList.map((movie) => ({
        movie,
        inFavorites: true,
        inWatchlist: watchlistItems.some((w) => w.tmdbId === movie.tmdbId),
      })),
    [favoritesList, watchlistItems],
  )

  const watchlistEntries = useMemo<CombinedCollectionItem[]>(
    () =>
      watchlistItems.map((movie) => ({
        movie,
        inFavorites: favoritesList.some((f) => f.tmdbId === movie.tmdbId),
        inWatchlist: true,
      })),
    [watchlistItems, favoritesList],
  )

  const activeItems =
    activeTab === 'favorites'
      ? favoriteEntries
      : activeTab === 'watchlist'
        ? watchlistEntries
        : combinedItems

  const activeSearch = searchByTab[activeTab]
  const activeSort =
    activeTab === 'all' && sortByTab.all === 'recent'
      ? 'title'
      : sortByTab[activeTab]

  const filteredItems = useMemo(() => {
    const query = activeSearch.trim().toLowerCase()
    const matching = query
      ? activeItems.filter(({ movie }) => {
          const title = movie.title.toLowerCase()
          const original = movie.originalTitle?.toLowerCase() ?? ''
          return title.includes(query) || original.includes(query)
        })
      : activeItems

    return sortCollectionItems(matching, activeSort)
  }, [activeItems, activeSearch, activeSort])

  const isFavoritesReady = !favoritesQuery.isLoading && !favoritesQuery.isError
  const isWatchlistReady = !watchlistQuery.isLoading && !watchlistQuery.isError

  const favoritesCount = isFavoritesReady ? favoritesList.length : null
  const watchlistCount = isWatchlistReady ? watchlistItems.length : null
  const allSavedCount =
    isFavoritesReady && isWatchlistReady ? combinedItems.length : null

  const isActiveViewLoading =
    activeTab === 'favorites'
      ? favoritesQuery.isLoading
      : activeTab === 'watchlist'
        ? watchlistQuery.isLoading
        : favoritesQuery.isLoading || watchlistQuery.isLoading

  const isBothError = favoritesQuery.isError && watchlistQuery.isError
  const isActiveViewError =
    activeTab === 'favorites'
      ? favoritesQuery.isError
      : activeTab === 'watchlist'
        ? watchlistQuery.isError
        : isBothError

  const isRefreshing =
    activeTab === 'favorites'
      ? favoritesQuery.isFetching && !favoritesQuery.isLoading
      : activeTab === 'watchlist'
        ? watchlistQuery.isFetching && !watchlistQuery.isLoading
        : (favoritesQuery.isFetching || watchlistQuery.isFetching) &&
          !isActiveViewLoading

  const handleTabChange = (nextTab: CollectionTab) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (nextTab === 'all') {
          next.delete('tab')
        } else {
          next.set('tab', nextTab)
        }
        return next
      },
      { preventScrollReset: true },
    )
  }

  const currentUrlWithQuery = `${location.pathname}${location.search}`

  const tabs = [
    { value: 'all' as const, label: 'All Saved', count: allSavedCount },
    { value: 'favorites' as const, label: 'Favourites', count: favoritesCount },
    { value: 'watchlist' as const, label: 'Watchlist', count: watchlistCount },
  ]

  const renderEmptyState = () => {
    if (activeSearch.trim().length > 0) {
      return (
        <StateFeedback
          eyebrow="No Matches"
          title={`No saved films matched "${activeSearch.trim()}"`}
          description="Try a different title or reset the filter to view the full collection."
          action={
            <button
              type="button"
              onClick={() =>
                setSearchByTab((prev) => ({ ...prev, [activeTab]: '' }))
              }
              className="inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-[4px] border border-hairline-strong bg-nocturne-elevated px-3.5 text-xs font-medium text-moonstone transition-colors hover:border-verdant-soft/50"
            >
              Reset search
            </button>
          }
        />
      )
    }

    if (activeTab === 'favorites') {
      return (
        <StateFeedback
          eyebrow="Favourites"
          title="Your favourites will find their place here."
          description="Keep track of the films that linger long after the credits. Explore the catalogue to curate what stays with you."
          action={
            <LinkButton to="/movies" variant="secondary" size="sm">
              Explore Movies
            </LinkButton>
          }
        />
      )
    }

    if (activeTab === 'watchlist') {
      return (
        <StateFeedback
          eyebrow="Watchlist"
          title="A few stories are waiting for you."
          description="Save films from across Kagora to queue what you intend to watch next."
          action={
            <LinkButton to="/movies" variant="secondary" size="sm">
              Browse Catalogue
            </LinkButton>
          }
        />
      )
    }

    return (
      <StateFeedback
        eyebrow="Private Archive"
        title="Your cinema archive is waiting."
        description="Save favourites and build your watchlist as you explore films, casts, and recommendations across Kagora."
        action={
          <LinkButton to="/movies" variant="secondary" size="sm">
            Discover Films
          </LinkButton>
        }
      />
    )
  }

  return (
    <div className="nocturne-atmosphere min-h-[75vh]">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12 lg:px-12">
        <header className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-[11px] font-medium tracking-[0.16em] text-verdant-soft uppercase">
              {currentUser?.name
                ? `Private Archive · ${currentUser.name}`
                : 'Private Archive'}
            </p>
            <h1 className="mt-2.5 font-display text-4xl leading-[1.06] text-moonstone sm:text-5xl">
              Your cinema, collected.
            </h1>
            <p className="mt-2.5 text-sm leading-relaxed text-moonstone-secondary sm:text-base">
              Every film worth remembering, gathered in one place.
            </p>
          </div>

          <dl className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-hairline pt-4 text-xs text-moonstone-muted lg:border-t-0 lg:pt-0">
            <div className="flex items-baseline gap-2">
              <dt className="tracking-[0.08em] uppercase">Unique Films</dt>
              <dd className="font-display text-xl text-moonstone tabular-nums">
                {allSavedCount === null ? '—' : allSavedCount.toLocaleString()}
              </dd>
            </div>
            <span className="h-3.5 w-px bg-hairline-strong" aria-hidden="true" />
            <div className="flex items-baseline gap-2">
              <dt className="tracking-[0.08em] uppercase">Favourites</dt>
              <dd className="font-display text-xl text-copper tabular-nums">
                {favoritesCount === null ? '—' : favoritesCount.toLocaleString()}
              </dd>
            </div>
            <span className="h-3.5 w-px bg-hairline-strong" aria-hidden="true" />
            <div className="flex items-baseline gap-2">
              <dt className="tracking-[0.08em] uppercase">Watchlist</dt>
              <dd className="font-display text-xl text-verdant-soft tabular-nums">
                {watchlistCount === null ? '—' : watchlistCount.toLocaleString()}
              </dd>
            </div>
          </dl>
        </header>

        <CollectionsToolbar
          activeTab={activeTab}
          tabs={tabs}
          searchValue={activeSearch}
          sortValue={activeSort}
          showFilterControls={
            !isActiveViewLoading && !isActiveViewError && activeItems.length > 0
          }
          isRefreshing={isRefreshing}
          onTabChange={handleTabChange}
          onSearchChange={(value) =>
            setSearchByTab((prev) => ({ ...prev, [activeTab]: value }))
          }
          onClearSearch={() =>
            setSearchByTab((prev) => ({ ...prev, [activeTab]: '' }))
          }
          onSortChange={(nextSort) =>
            setSortByTab((prev) => ({ ...prev, [activeTab]: nextSort }))
          }
        />

        {hasInvalidTab ? (
          <div className="mt-6">
            <StateFeedback
              eyebrow="Archive View"
              title="Showing all saved films"
              description="The requested collection tab parameter was unrecognized, so your full saved archive is shown instead."
              action={
                <button
                  type="button"
                  onClick={() => handleTabChange('all')}
                  className="inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-[4px] border border-hairline-strong bg-nocturne-elevated px-3.5 text-xs font-medium text-moonstone transition-colors hover:border-verdant-soft/50"
                >
                  Normalize URL
                </button>
              }
            />
          </div>
        ) : null}

        {activeTab === 'all' &&
        !isBothError &&
        (favoritesQuery.isError || watchlistQuery.isError) ? (
          <div className="mt-6">
            <StateFeedback
              tone="error"
              eyebrow="Partial Sync"
              title={
                favoritesQuery.isError
                  ? 'Could not load your favourites'
                  : 'Could not load your watchlist'
              }
              description={
                favoritesQuery.isError
                  ? 'Your watchlist loaded below, though favourites could not be retrieved right now.'
                  : 'Your favourites loaded below, though your watchlist could not be retrieved right now.'
              }
              onRetry={() => {
                if (favoritesQuery.isError) void favoritesQuery.refetch()
                if (watchlistQuery.isError) void watchlistQuery.refetch()
              }}
            />
          </div>
        ) : null}

        <div
          id="collections-archive-panel"
          role="tabpanel"
          aria-labelledby={`collections-tab-${activeTab}`}
          className="mt-8"
        >
          {isActiveViewLoading ? (
            <div
              aria-label="Loading saved collection"
              className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5"
            >
              {Array.from({ length: 10 }, (_, idx) => (
                <CollectionMovieSkeleton key={idx} />
              ))}
            </div>
          ) : isActiveViewError ? (
            <StateFeedback
              tone="error"
              eyebrow="Archive Unavailable"
              title={
                activeTab === 'favorites'
                  ? 'Unable to load your favourites'
                  : activeTab === 'watchlist'
                    ? 'Unable to load your watchlist'
                    : 'Unable to load your saved archive'
              }
              description="Kagora could not reach your collection records right now. Please try again."
              onRetry={() => {
                if (activeTab === 'favorites') {
                  void favoritesQuery.refetch()
                  return
                }
                if (activeTab === 'watchlist') {
                  void watchlistQuery.refetch()
                  return
                }
                void favoritesQuery.refetch()
                void watchlistQuery.refetch()
              }}
            />
          ) : filteredItems.length === 0 ? (
            activeTab === 'all' &&
            (favoritesQuery.isError || watchlistQuery.isError) &&
            activeSearch.trim().length === 0 ? null : (
              renderEmptyState()
            )
          ) : (
            <>
              <SectionRule
                index={
                  activeTab === 'favorites'
                    ? 'I.'
                    : activeTab === 'watchlist'
                      ? 'II.'
                      : 'I.'
                }
                label={
                  activeTab === 'favorites'
                    ? 'Saved Favourites'
                    : activeTab === 'watchlist'
                      ? 'Queued for Later'
                      : 'Complete Saved Archive'
                }
              />

              <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
                {filteredItems.map((item) => (
                  <CollectionMovieCard
                    key={item.movie.tmdbId}
                    item={item}
                    activeTab={activeTab}
                    fromCollectionsUrl={currentUrlWithQuery}
                    isFavoritePending={pendingFavoriteIds.has(item.movie.tmdbId)}
                    isWatchlistPending={pendingWatchlistIds.has(item.movie.tmdbId)}
                    onRemoveFavorite={(id) => {
                      void removeFavorite(id)
                    }}
                    onRemoveWatchlist={(id) => {
                      void removeWatchlist(id)
                    }}
                  />
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
