import {
  PiFilmSlate,
  PiFilmSlateFill,
  PiHeartStraight,
  PiHeartStraightFill,
} from 'react-icons/pi'
import { CinemaArtworkImage } from '@/features/movies/components/CinemaArtworkImage'
import { MovieMetaLine } from '@/features/movies/components/MovieMetaLine'
import type { MovieSummary } from '@/features/movies/types/movie.types'
import { getOfficialVerdictConfig } from '@/features/reviews/constants/verdicts'
import type { KagoraMeterSummary } from '@/features/reviews/types/review.types'
import { cn } from '@/lib/cn'

interface CatalogueMovieCardProps {
  movie: MovieSummary
  kagoraMeter?: KagoraMeterSummary
  isFavorited: boolean
  isWatchlisted: boolean
  isFavoritePending: boolean
  isWatchlistPending: boolean
  onOpenFilm: (movie: MovieSummary) => void
  onToggleFavorite: (movie: MovieSummary) => void
  onToggleWatchlist: (movie: MovieSummary) => void
}

export function CatalogueMovieCard({
  movie,
  kagoraMeter,
  isFavorited,
  isWatchlisted,
  isFavoritePending,
  isWatchlistPending,
  onOpenFilm,
  onToggleFavorite,
  onToggleWatchlist,
}: CatalogueMovieCardProps) {
  const officialVerdict = getOfficialVerdictConfig(kagoraMeter)

  return (
    <article className="flex w-full min-w-0 flex-col">
      <button
        type="button"
        onClick={() => onOpenFilm(movie)}
        aria-label={`Inspect ${movie.title}`}
        className="group flex w-full min-w-0 flex-1 cursor-pointer flex-col text-left focus-visible:outline-none"
      >
        <div className="relative aspect-[2/3] w-full overflow-hidden rounded-[4px] border border-hairline bg-nocturne-surface transition-[border-color] duration-300 group-hover:border-hairline-verdant group-focus-visible:ring-2 group-focus-visible:ring-verdant-soft">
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
            className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-nocturne/75 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          />
        </div>

        <div className="mt-3 w-full min-w-0">
          <h2 className="line-clamp-1 font-sans text-sm font-medium text-moonstone transition-colors duration-200 group-hover:text-verdant-soft">
            {movie.title}
          </h2>

          <MovieMetaLine
            releaseYear={movie.releaseYear}
            language={movie.language}
            rating={movie.rating}
            className="mt-1"
          />

          {officialVerdict ? (
            <p
              aria-label={`Kagora community verdict: ${officialVerdict.label}`}
              title={`Kagora community verdict: ${officialVerdict.label}`}
              className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium tracking-[0.04em] uppercase"
            >
              <span
                aria-hidden="true"
                style={officialVerdict.swatchStyle}
                className="h-1.5 w-1.5 shrink-0 rounded-full border"
              />
              <span className={cn('truncate', officialVerdict.headlineTextClass)}>
                {officialVerdict.label}
              </span>
            </p>
          ) : null}
        </div>
      </button>

      <div className="mt-auto flex w-full min-w-0 items-center gap-1.5 pt-2.5 sm:gap-2">
        <button
          type="button"
          disabled={isFavoritePending}
          aria-pressed={isFavorited}
          aria-label={
            isFavorited
              ? `Remove ${movie.title} from favourites`
              : `Add ${movie.title} to favourites`
          }
          onClick={() => onToggleFavorite(movie)}
          className={cn(
            'box-border inline-flex min-h-[38px] min-w-0 flex-1 basis-0 cursor-pointer items-center justify-center gap-1 rounded-[4px] border px-1.5 text-[11px] font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-55 sm:gap-1.5 sm:px-2.5 sm:text-xs',
            isFavorited
              ? 'border-hairline-ember bg-ember-deep/50 text-copper hover:bg-ember-deep/75'
              : 'border-hairline bg-nocturne-surface/80 text-moonstone-muted hover:border-hairline-strong hover:text-moonstone',
          )}
        >
          {isFavorited ? (
            <PiHeartStraightFill className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          ) : (
            <PiHeartStraight className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          )}
          <span className="min-w-0 truncate">
            {isFavoritePending ? 'Saving...' : isFavorited ? 'Favourited' : 'Favourite'}
          </span>
        </button>

        <button
          type="button"
          disabled={isWatchlistPending}
          aria-pressed={isWatchlisted}
          aria-label={
            isWatchlisted
              ? `Remove ${movie.title} from watchlist`
              : `Add ${movie.title} to watchlist`
          }
          onClick={() => onToggleWatchlist(movie)}
          className={cn(
            'box-border inline-flex min-h-[38px] min-w-0 flex-1 basis-0 cursor-pointer items-center justify-center gap-1 rounded-[4px] border px-1.5 text-[11px] font-medium transition-colors duration-200 disabled:cursor-not-allowed disabled:opacity-55 sm:gap-1.5 sm:px-2.5 sm:text-xs',
            isWatchlisted
              ? 'border-hairline-verdant bg-verdant-deep/65 text-verdant-soft hover:bg-verdant/45'
              : 'border-hairline bg-nocturne-surface/80 text-moonstone-muted hover:border-hairline-strong hover:text-moonstone',
          )}
        >
          {isWatchlisted ? (
            <PiFilmSlateFill className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          ) : (
            <PiFilmSlate className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" aria-hidden="true" />
          )}
          <span className="min-w-0 truncate">
            {isWatchlistPending ? 'Saving...' : isWatchlisted ? 'Watchlisted' : 'Watchlist'}
          </span>
        </button>
      </div>
    </article>
  )
}
