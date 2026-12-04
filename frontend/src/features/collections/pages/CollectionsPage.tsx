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
    <div className="nocturne-atmosphere min-h-[75vh] overflow-x-clip">
      <div className="mx-auto max-w-6xl px-5 pt-7 pb-14 sm:px-8 sm:pt-9 sm:pb-16 lg:px-12">
        <header className="mb-8 border-b border-hairline pb-5 sm:mb-10 sm:pb-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] font-medium tracking-[0.16em] text-verdant-soft uppercase">
              {currentUser?.name
                ? `Private Archive · ${currentUser.name}`
                : 'Private Archive'}
            </p>

            {!isBothError ? (
              <p className="text-[11px] font-medium tracking-[0.14em] text-moonstone-muted uppercase tabular-nums">
                {isInitialLoading
                  ? 'Your Archive · Loading'
                  : `Your Archive · ${distinctArchiveCount.toLocaleString()} ${
                      distinctArchiveCount === 1 ? 'film' : 'films'
                    } collected`}
              </p>
            ) : null}
          </div>

          <h1 className="mt-2.5 font-display text-4xl leading-[1.03] text-moonstone sm:text-[3.25rem]">
            Your cinema, collected.
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-moonstone-secondary sm:text-base">
            Every film worth remembering, gathered into two personal volumes.
          </p>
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
          <div className="mx-auto grid max-w-5xl grid-cols-1 items-start gap-14 md:grid-cols-2 md:gap-8 lg:gap-14">
            <CollectionAlbumCard
              collection="favorites"
              to="/collections/favorites"
              indexLabel="I."
              volumeLabel="Vol. 01 — The Keepers"
              title="Favourites"
              descriptor="Your most loved films."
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
              volumeLabel="Vol. 02 — To Be Discovered"
              title="Watchlist"
              descriptor="Stories waiting to be discovered."
              movies={watchlistItems}
              isLoading={watchlistQuery.isLoading}
              isError={watchlistQuery.isError}
              onRetry={() => {
                void watchlistQuery.refetch()
              }}
              className="md:mt-10 lg:mt-12"
            />
          </div>
        )}
      </div>
    </div>
  )
}
