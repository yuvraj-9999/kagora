import { useMemo } from 'react'
import { Navigate, useSearchParams } from 'react-router'
import { StateFeedback } from '@/components/ui/StateFeedback'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { CollectionAlbumCard } from '@/features/collections/components/CollectionAlbumCard'
import {
  useFavoritesCollection,
  useWatchlistCollection,
} from '@/features/collections/hooks/useCollectionsActions'
import {
  countDistinctArchivedFilms,
  deduplicateMovies,
} from '@/features/collections/utils/collectionHelpers'

export function CollectionsPage() {
  const [searchParams] = useSearchParams()
  const currentUser = useAuthStore((state) => state.user)

  const favoritesQuery = useFavoritesCollection()
  const watchlistQuery = useWatchlistCollection()

  const favoritesList = useMemo(
    () => deduplicateMovies(favoritesQuery.data ?? []),
    [favoritesQuery.data],
  )
  const watchlistItems = useMemo(
    () => deduplicateMovies(watchlistQuery.data ?? []),
    [watchlistQuery.data],
  )

  const legacyTab = searchParams.get('tab')
  if (legacyTab === 'favorites') {
    return <Navigate to="/collections/favorites" replace />
  }
  if (legacyTab === 'watchlist') {
    return <Navigate to="/collections/watchlist" replace />
  }

  const isInitialLoading = favoritesQuery.isLoading && watchlistQuery.isLoading
  const isBothError = favoritesQuery.isError && watchlistQuery.isError
  const distinctArchiveCount = countDistinctArchivedFilms(
    favoritesList,
    watchlistItems,
  )

  return (
    <div className="nocturne-atmosphere min-h-[75vh]">
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14 lg:px-12">
        <header className="mb-10 max-w-2xl sm:mb-12">
          <p className="text-[11px] font-medium tracking-[0.16em] text-verdant-soft uppercase">
            {currentUser?.name
              ? `Private Archive · ${currentUser.name}`
              : 'Private Archive'}
          </p>
          <h1 className="mt-2.5 font-display text-4xl leading-[1.05] text-moonstone sm:text-5xl">
            Your cinema, collected.
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-moonstone-secondary sm:text-base">
            Every film worth remembering, gathered into two personal volumes.
          </p>

          {!isBothError ? (
            <p className="mt-5 text-[11px] font-medium tracking-[0.14em] text-moonstone-muted uppercase tabular-nums">
              {isInitialLoading
                ? 'Your Archive · Loading'
                : `Your Archive · ${distinctArchiveCount.toLocaleString()} ${
                    distinctArchiveCount === 1 ? 'film' : 'films'
                  } collected`}
            </p>
          ) : null}
        </header>

        {isBothError ? (
          <StateFeedback
            tone="error"
            eyebrow="Archive Unavailable"
            title="Unable to load your cinema albums"
            description="Kagora could not reach your collection records right now. Please try again."
            onRetry={() => {
              void favoritesQuery.refetch()
              void watchlistQuery.refetch()
            }}
          />
        ) : (
          <div className="grid grid-cols-1 gap-7 md:grid-cols-2 lg:gap-10">
            <CollectionAlbumCard
              collection="favorites"
              to="/collections/favorites"
              indexLabel="I."
              eyebrow="Favourites"
              title="Favourites"
              descriptor="Your most loved films"
              movies={favoritesList}
              isLoading={favoritesQuery.isLoading}
              isError={favoritesQuery.isError}
              onRetry={() => {
                void favoritesQuery.refetch()
              }}
            />

            <CollectionAlbumCard
              collection="watchlist"
              to="/collections/watchlist"
              indexLabel="II."
              eyebrow="Watchlist"
              title="Watchlist"
              descriptor="Stories waiting to be discovered"
              movies={watchlistItems}
              isLoading={watchlistQuery.isLoading}
              isError={watchlistQuery.isError}
              onRetry={() => {
                void watchlistQuery.refetch()
              }}
            />
          </div>
        )}
      </div>
    </div>
  )
}
