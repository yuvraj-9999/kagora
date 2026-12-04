import { useMemo, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { HiOutlineArrowLeft } from 'react-icons/hi2'
import { LinkButton } from '@/components/ui/Button'
import { StateFeedback } from '@/components/ui/StateFeedback'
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
  CollectionShelfKind,
  CollectionSort,
} from '@/features/collections/types/collection.types'
import {
  deduplicateMovies,
  filterAndSortShelfMovies,
} from '@/features/collections/utils/collectionHelpers'
import { cn } from '@/lib/cn'

interface CollectionDetailPageProps {
  collection: CollectionShelfKind
}

const COLLECTION_META: Record<
  CollectionShelfKind,
  {
    indexLabel: string
    eyebrow: string
    title: string
    descriptor: string
    emptyTitle: string
    emptyDescription: string
    emptyCta: string
    errorTitle: string
    errorDescription: string
  }
> = {
  favorites: {
    indexLabel: 'I.',
    eyebrow: 'Private Archive · Favourites',
    title: 'Your Favourites',
    descriptor: 'Your most loved films, gathered in one shelf.',
    emptyTitle: "You haven't saved any favourite films yet.",
    emptyDescription:
      'Keep track of the films that linger long after the credits. Explore the catalogue to curate what stays with you.',
    emptyCta: 'Explore Movies',
    errorTitle: 'Unable to load your favourites',
    errorDescription:
      'Kagora could not reach your favourite films right now. Please try again.',
  },
  watchlist: {
    indexLabel: 'II.',
    eyebrow: 'Private Archive · Watchlist',
    title: 'Your Watchlist',
    descriptor: 'Stories waiting to be discovered.',
    emptyTitle: 'Your watchlist is still open.',
    emptyDescription:
      'Save films from across Kagora to queue what you intend to watch next.',
    emptyCta: 'Browse Catalogue',
    errorTitle: 'Unable to load your watchlist',
    errorDescription:
      'Kagora could not reach your watchlist right now. Please try again.',
  },
}

export function CollectionDetailPage({ collection }: CollectionDetailPageProps) {
  const location = useLocation()
  const favoritesQuery = useFavoritesCollection()
  const watchlistQuery = useWatchlistCollection()
  const {
    pendingFavoriteIds,
    pendingWatchlistIds,
    removeFavorite,
    removeWatchlist,
  } = useMovieCollectionsActions()

  const [searchQuery, setSearchQuery] = useState('')
  const [sortOrder, setSortOrder] = useState<CollectionSort>('recent')

  const activeQuery =
    collection === 'favorites' ? favoritesQuery : watchlistQuery
  const pendingIds =
    collection === 'favorites' ? pendingFavoriteIds : pendingWatchlistIds
  const handleRemove =
    collection === 'favorites' ? removeFavorite : removeWatchlist

  const movies = useMemo(
    () => deduplicateMovies(activeQuery.data ?? []),
    [activeQuery.data],
  )
  const filteredMovies = useMemo(
    () => filterAndSortShelfMovies(movies, searchQuery, sortOrder),
    [movies, searchQuery, sortOrder],
  )

  const meta = COLLECTION_META[collection]
  const trimmedSearch = searchQuery.trim()
  const isFiltering = trimmedSearch.length > 0
  const isRefreshing = activeQuery.isFetching && !activeQuery.isLoading
  const currentUrlWithQuery = `${location.pathname}${location.search}`

  return (
    <div className="nocturne-atmosphere min-h-[75vh]">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12 lg:px-12">
        <Link
          to="/collections"
          className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.06em] text-moonstone-secondary uppercase transition-colors hover:text-verdant-soft"
        >
          <HiOutlineArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Collections</span>
        </Link>

        <header className="mt-6 mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p
              className={cn(
                'text-[11px] font-medium tracking-[0.16em] uppercase',
                collection === 'favorites' ? 'text-copper' : 'text-verdant-soft',
              )}
            >
              {meta.eyebrow}
            </p>
            <h1 className="mt-2 font-display text-4xl leading-[1.05] text-moonstone sm:text-5xl">
              {meta.title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-moonstone-secondary sm:text-base">
              {meta.descriptor}
            </p>
          </div>

          {!activeQuery.isLoading && !activeQuery.isError ? (
            <p className="text-xs font-medium tracking-[0.08em] text-moonstone-muted uppercase tabular-nums">
              {movies.length.toLocaleString()}{' '}
              {movies.length === 1 ? 'film' : 'films'}
              {isFiltering && movies.length > 0 ? (
                <span className="text-moonstone-subtle">
                  {' '}
                  &middot; {filteredMovies.length.toLocaleString()} shown
                </span>
              ) : null}
            </p>
          ) : null}
        </header>

        {!activeQuery.isLoading && !activeQuery.isError && movies.length > 0 ? (
          <CollectionsToolbar
            searchValue={searchQuery}
            sortValue={sortOrder}
            isRefreshing={isRefreshing}
            onSearchChange={setSearchQuery}
            onClearSearch={() => setSearchQuery('')}
            onSortChange={setSortOrder}
          />
        ) : null}

        <div className="mt-9">
          {activeQuery.isLoading ? (
            <div
              aria-label={`Loading ${meta.title.toLowerCase()}`}
              className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6"
            >
              {Array.from({ length: 12 }, (_, idx) => (
                <CollectionMovieSkeleton key={idx} />
              ))}
            </div>
          ) : activeQuery.isError ? (
            <StateFeedback
              tone="error"
              eyebrow={meta.eyebrow}
              title={meta.errorTitle}
              description={meta.errorDescription}
              onRetry={() => {
                void activeQuery.refetch()
              }}
            />
          ) : movies.length === 0 ? (
            <StateFeedback
              eyebrow={meta.eyebrow}
              title={meta.emptyTitle}
              description={meta.emptyDescription}
              action={
                <LinkButton to="/movies" variant="secondary" size="sm">
                  {meta.emptyCta}
                </LinkButton>
              }
            />
          ) : filteredMovies.length === 0 && isFiltering ? (
            <StateFeedback
              eyebrow="No Matches"
              title={`No films matched "${trimmedSearch}"`}
              description="Try a different title or reset the filter to view this full collection."
              action={
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-[4px] border border-hairline-strong bg-nocturne-elevated px-3.5 text-xs font-medium text-moonstone transition-colors hover:border-verdant-soft/50"
                >
                  Reset search
                </button>
              }
            />
          ) : (
            <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 sm:gap-x-5 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {filteredMovies.map((movie) => (
                <CollectionMovieCard
                  key={`${collection}-${movie.tmdbId}`}
                  movie={movie}
                  shelf={collection}
                  fromCollectionsUrl={currentUrlWithQuery}
                  isPending={pendingIds.has(movie.tmdbId)}
                  onRemove={(id) => {
                    void handleRemove(id)
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
