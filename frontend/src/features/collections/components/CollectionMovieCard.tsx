import { Link } from 'react-router'
import {
  HiBookmark,
  HiHeart,
  HiOutlineXMark,
} from 'react-icons/hi2'
import { CinemaArtworkImage } from '@/features/movies/components/CinemaArtworkImage'
import { MovieMetaLine } from '@/features/movies/components/MovieMetaLine'
import type {
  CollectionTab,
  CombinedCollectionItem,
} from '@/features/collections/types/collection.types'
import { cn } from '@/lib/cn'

interface CollectionMovieCardProps {
  item: CombinedCollectionItem
  activeTab: CollectionTab
  fromCollectionsUrl: string
  isFavoritePending: boolean
  isWatchlistPending: boolean
  onRemoveFavorite: (tmdbId: number) => void
  onRemoveWatchlist: (tmdbId: number) => void
}

export function CollectionMovieCard({
  item,
  activeTab,
  fromCollectionsUrl,
  isFavoritePending,
  isWatchlistPending,
  onRemoveFavorite,
  onRemoveWatchlist,
}: CollectionMovieCardProps) {
  const { movie, inFavorites, inWatchlist } = item
  const movieLinkState = { fromCollections: fromCollectionsUrl }

  const showRemoveFavorite =
    inFavorites && (activeTab === 'favorites' || activeTab === 'all')
  const showRemoveWatchlist =
    inWatchlist && (activeTab === 'watchlist' || activeTab === 'all')

  return (
    <article className="flex flex-col">
      <Link
        to={`/movies/${movie.tmdbId}`}
        state={movieLinkState}
        className="group block focus-visible:outline-none"
      >
        <div className="relative aspect-[2/3] overflow-hidden rounded-[4px] border border-hairline bg-nocturne-surface transition-[border-color] duration-300 group-hover:border-hairline-verdant group-focus-visible:ring-2 group-focus-visible:ring-verdant-soft">
          <CinemaArtworkImage
            url={movie.posterUrl}
            alt={`${movie.title} poster`}
            title={movie.title}
            year={movie.releaseYear}
            kind="poster"
            size="card"
            sizes="(max-width: 639px) 46vw, (max-width: 1023px) 30vw, (max-width: 1279px) 22vw, 18vw"
            loading="lazy"
            imageClassName="group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-nocturne/85 via-nocturne/35 to-transparent"
          />

          {activeTab === 'all' ? (
            <div className="pointer-events-none absolute right-2 bottom-2 left-2 flex flex-wrap gap-1.5">
              {inFavorites ? (
                <span className="inline-flex items-center gap-1 rounded-[3px] border border-hairline-ember bg-nocturne/85 px-2 py-0.5 text-[10px] font-medium tracking-[0.06em] text-copper uppercase backdrop-blur-xs">
                  <HiHeart className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Favourite</span>
                </span>
              ) : null}
              {inWatchlist ? (
                <span className="inline-flex items-center gap-1 rounded-[3px] border border-hairline-verdant bg-nocturne/85 px-2 py-0.5 text-[10px] font-medium tracking-[0.06em] text-verdant-soft uppercase backdrop-blur-xs">
                  <HiBookmark className="h-3 w-3 shrink-0" aria-hidden="true" />
                  <span>Watchlist</span>
                </span>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="mt-3">
          <h2 className="line-clamp-1 font-sans text-sm font-medium text-moonstone transition-colors duration-200 group-hover:text-verdant-soft">
            {movie.title}
          </h2>

          <MovieMetaLine
            releaseYear={movie.releaseYear}
            language={movie.language}
            rating={movie.rating}
            className="mt-1"
          />
        </div>
      </Link>

      <div className="mt-3 flex flex-col gap-2 pt-0.5">
        {showRemoveFavorite ? (
          <button
            type="button"
            disabled={isFavoritePending}
            aria-label={`Remove ${movie.title} from favourites`}
            onClick={() => onRemoveFavorite(movie.tmdbId)}
            className={cn(
              'inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border px-2.5 text-xs font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-55',
              'border-hairline-ember bg-ember-deep/35 text-copper hover:bg-ember-deep/65 hover:text-moonstone',
            )}
          >
            <HiOutlineXMark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {isFavoritePending
                ? 'Removing...'
                : activeTab === 'all'
                  ? 'Remove Favourite'
                  : 'Remove from Favourites'}
            </span>
          </button>
        ) : null}

        {showRemoveWatchlist ? (
          <button
            type="button"
            disabled={isWatchlistPending}
            aria-label={`Remove ${movie.title} from watchlist`}
            onClick={() => onRemoveWatchlist(movie.tmdbId)}
            className={cn(
              'inline-flex min-h-[38px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border px-2.5 text-xs font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-55',
              'border-hairline-strong bg-nocturne-surface/85 text-moonstone-secondary hover:border-hairline-verdant hover:bg-nocturne-elevated hover:text-moonstone',
            )}
          >
            <HiOutlineXMark className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">
              {isWatchlistPending
                ? 'Removing...'
                : activeTab === 'all'
                  ? 'Remove Watchlist'
                  : 'Remove from Watchlist'}
            </span>
          </button>
        ) : null}
      </div>
    </article>
  )
}

export function CollectionMovieSkeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={className}>
      <div className="aspect-[2/3] animate-pulse rounded-[4px] border border-hairline bg-nocturne-surface" />
      <div className="mt-3 h-4 w-4/5 animate-pulse bg-nocturne-elevated" />
      <div className="mt-1.5 h-3 w-2/5 animate-pulse bg-nocturne-surface" />
      <div className="mt-3 h-[38px] w-full animate-pulse rounded-[4px] bg-nocturne-surface/70" />
    </div>
  )
}
