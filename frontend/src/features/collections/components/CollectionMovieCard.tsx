import { Link } from 'react-router'
import { HiOutlineArrowPath, HiOutlineXMark } from 'react-icons/hi2'
import type { CollectionShelfKind } from '@/features/collections/types/collection.types'
import { CinemaArtworkImage } from '@/features/movies/components/CinemaArtworkImage'
import { MovieMetaLine } from '@/features/movies/components/MovieMetaLine'
import type { MovieSummary } from '@/features/movies/types/movie.types'
import { cn } from '@/lib/cn'

interface CollectionMovieCardProps {
  movie: MovieSummary
  shelf: CollectionShelfKind
  fromCollectionsUrl: string
  isPending: boolean
  onRemove: (tmdbId: number) => void
}

export function CollectionMovieCard({
  movie,
  shelf,
  fromCollectionsUrl,
  isPending,
  onRemove,
}: CollectionMovieCardProps) {
  const movieLinkState = { fromCollections: fromCollectionsUrl }
  const removeLabel =
    shelf === 'favorites'
      ? `Remove ${movie.title} from favourites`
      : `Remove ${movie.title} from watchlist`

  return (
    <article className="group/card flex flex-col">
      <div
        className={cn(
          'relative aspect-[2/3] overflow-hidden rounded-[4px] border border-hairline bg-nocturne-surface transition-[border-color] duration-300',
          shelf === 'favorites'
            ? 'group-hover/card:border-hairline-ember'
            : 'group-hover/card:border-hairline-verdant',
        )}
      >
        <Link
          to={`/movies/${movie.tmdbId}`}
          state={movieLinkState}
          aria-label={`View ${movie.title}`}
          className="block h-full w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verdant-soft"
        >
          <CinemaArtworkImage
            url={movie.posterUrl}
            alt={`${movie.title} poster`}
            title={movie.title}
            year={movie.releaseYear}
            kind="poster"
            size="card"
            sizes="(max-width: 639px) 44vw, (max-width: 767px) 30vw, (max-width: 1023px) 22vw, (max-width: 1279px) 18vw, 15vw"
            loading="lazy"
            imageClassName="group-hover/card:scale-[1.03] motion-reduce:group-hover/card:scale-100"
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-nocturne/75 to-transparent opacity-0 transition-opacity duration-300 group-hover/card:opacity-100"
          />
        </Link>

        <button
          type="button"
          disabled={isPending}
          aria-label={removeLabel}
          title={
            isPending
              ? 'Removing...'
              : shelf === 'favorites'
                ? 'Remove from Favourites'
                : 'Remove from Watchlist'
          }
          onClick={() => onRemove(movie.tmdbId)}
          className={cn(
            'absolute top-2 right-2 z-10 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[4px] border border-hairline-strong bg-nocturne/85 text-moonstone-secondary backdrop-blur-xs transition-[opacity,border-color,background-color,color] duration-200 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-verdant-soft focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-75',
            shelf === 'favorites'
              ? 'hover:border-hairline-ember hover:bg-ember-deep/90 hover:text-moonstone'
              : 'hover:border-hairline-verdant hover:bg-verdant-deep/90 hover:text-moonstone',
            isPending
              ? 'opacity-100'
              : 'opacity-90 md:opacity-0 md:group-hover/card:opacity-100 md:group-focus-within/card:opacity-100',
          )}
        >
          {isPending ? (
            <HiOutlineArrowPath className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <HiOutlineXMark className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      <Link
        to={`/movies/${movie.tmdbId}`}
        state={movieLinkState}
        className="mt-2.5 block focus-visible:outline-none"
      >
        <h3 className="line-clamp-1 font-sans text-sm font-medium text-moonstone-secondary transition-colors duration-200 group-hover/card:text-verdant-soft">
          {movie.title}
        </h3>

        <MovieMetaLine
          releaseYear={movie.releaseYear}
          language={movie.language}
          rating={movie.rating}
          className="mt-1"
        />
      </Link>
    </article>
  )
}

export function CollectionMovieSkeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={className}>
      <div className="aspect-[2/3] animate-pulse rounded-[4px] border border-hairline bg-nocturne-surface" />
      <div className="mt-2.5 h-4 w-4/5 animate-pulse bg-nocturne-elevated" />
      <div className="mt-1.5 h-3 w-2/5 animate-pulse bg-nocturne-surface" />
    </div>
  )
}
