import { Link } from 'react-router'
import {
  HiOutlineArrowLeft,
  HiOutlinePencilSquare,
  HiOutlineStar,
} from 'react-icons/hi2'
import {
  PiFilmSlate,
  PiFilmSlateFill,
  PiHeartStraight,
  PiHeartStraightFill,
} from 'react-icons/pi'
import { Button } from '@/components/ui/Button'
import { CinemaArtworkImage } from '@/features/movies/components/CinemaArtworkImage'
import { MovieMetaLine } from '@/features/movies/components/MovieMetaLine'
import type { MovieDetails } from '@/features/movies/types/movie.types'
import { formatRating, formatRuntime } from '@/lib/format'

interface MovieDetailsHeroProps {
  movie: MovieDetails
  backTo: string
  backLabel: string
  isFavorited: boolean
  isWatchlisted: boolean
  isFavoritePending: boolean
  isWatchlistPending: boolean
  hasUserReview: boolean
  canReview?: boolean
  onToggleFavorite: () => void
  onToggleWatchlist: () => void
  onWriteOrEditReview: () => void
}

export function MovieDetailsHero({
  movie,
  backTo,
  backLabel,
  isFavorited,
  isWatchlisted,
  isFavoritePending,
  isWatchlistPending,
  hasUserReview,
  canReview = true,
  onToggleFavorite,
  onToggleWatchlist,
  onWriteOrEditReview,
}: MovieDetailsHeroProps) {
  const runtimeLabel = movie.runtime ? formatRuntime(movie.runtime) : null
  const directorNames = movie.credits?.directors?.map((d) => d.name) ?? []

  return (
    <section className="relative overflow-hidden border-b border-hairline bg-nocturne">
      {/* Full-bleed atmospheric backdrop */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        {movie.backdropUrl ? (
          <CinemaArtworkImage
            url={movie.backdropUrl}
            alt=""
            title={movie.title}
            year={movie.releaseYear}
            kind="backdrop"
            size="hero"
            sizes="100vw"
            loading="eager"
            fetchPriority="high"
            imageClassName="opacity-45 object-center"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-nocturne via-nocturne/80 to-nocturne/60" />
        <div className="absolute inset-0 bg-gradient-to-r from-nocturne/95 via-nocturne/65 to-nocturne/35" />
      </div>

      <div className="relative mx-auto max-w-7xl px-5 pt-8 pb-12 sm:px-8 sm:pt-10 sm:pb-16 lg:px-12 lg:py-16">
        <Link
          to={backTo}
          className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.06em] text-moonstone-secondary uppercase transition-colors hover:text-verdant-soft"
        >
          <HiOutlineArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>

        <div className="mt-8 grid gap-8 md:grid-cols-12 md:items-end lg:gap-12">
          <div className="md:col-span-4 lg:col-span-3">
            <div className="mx-auto w-48 overflow-hidden rounded-[4px] border border-hairline-strong bg-nocturne-surface shadow-[0_24px_56px_-16px_rgba(0,0,0,0.85)] sm:w-56 md:mx-0 md:w-full">
              <div className="aspect-[2/3]">
                <CinemaArtworkImage
                  url={movie.posterUrl}
                  alt={`${movie.title} poster`}
                  title={movie.title}
                  year={movie.releaseYear}
                  kind="poster"
                  size="hero"
                  sizes="(max-width: 767px) 224px, 280px"
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
            </div>
          </div>

          <div className="md:col-span-8 lg:col-span-9">
            <div className="flex flex-wrap items-center gap-3">
              {movie.status ? (
                <span className="rounded-[4px] border border-hairline-strong bg-nocturne-surface/80 px-2.5 py-1 text-[11px] font-medium tracking-[0.12em] text-moonstone-secondary uppercase">
                  {movie.status}
                </span>
              ) : null}

              {typeof movie.rating === 'number' && movie.rating > 0 ? (
                <span
                  aria-label={`TMDb rating ${formatRating(movie.rating)} out of 10`}
                  className="inline-flex items-center gap-1.5 rounded-[4px] border border-hairline-ember bg-nocturne-surface/85 px-2.5 py-1 text-xs font-medium text-moonstone tabular-nums"
                >
                  <HiOutlineStar className="h-3.5 w-3.5 text-copper" aria-hidden="true" />
                  <span className="text-moonstone-muted">TMDb</span>
                  <span>{formatRating(movie.rating)} / 10</span>
                </span>
              ) : null}
            </div>

            <h1 className="mt-4 font-display text-4xl leading-[1.03] text-moonstone sm:text-5xl lg:text-6xl">
              {movie.title}
            </h1>

            {movie.originalTitle && movie.originalTitle !== movie.title ? (
              <p className="mt-2 text-sm text-moonstone-muted">{movie.originalTitle}</p>
            ) : null}

            {movie.tagline ? (
              <p className="mt-3 font-display text-xl italic text-verdant-soft sm:text-2xl">
                {movie.tagline}
              </p>
            ) : null}

            <MovieMetaLine
              releaseYear={movie.releaseYear}
              runtimeLabel={runtimeLabel}
              directors={directorNames}
              language={movie.language}
              className="mt-4 text-moonstone-secondary"
            />

            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button
                type="button"
                variant={isFavorited ? 'secondary' : 'primary'}
                size="md"
                disabled={isFavoritePending}
                aria-pressed={isFavorited}
                onClick={onToggleFavorite}
              >
                {isFavorited ? (
                  <PiHeartStraightFill className="h-4 w-4 shrink-0 text-copper" aria-hidden="true" />
                ) : (
                  <PiHeartStraight className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {isFavoritePending
                    ? 'Saving...'
                    : isFavorited
                      ? 'Favourited'
                      : 'Add to Favourites'}
                </span>
              </Button>

              <Button
                type="button"
                variant="secondary"
                size="md"
                disabled={isWatchlistPending}
                aria-pressed={isWatchlisted}
                onClick={onToggleWatchlist}
              >
                {isWatchlisted ? (
                  <PiFilmSlateFill className="h-4 w-4 shrink-0 text-verdant-soft" aria-hidden="true" />
                ) : (
                  <PiFilmSlate className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {isWatchlistPending
                    ? 'Saving...'
                    : isWatchlisted
                      ? 'In Watchlist'
                      : 'Add to Watchlist'}
                </span>
              </Button>

              {canReview ? (
                <Button
                  type="button"
                  variant="ghost"
                  size="md"
                  onClick={onWriteOrEditReview}
                  className="border border-hairline-strong bg-nocturne-surface/65"
                >
                  <HiOutlinePencilSquare className="h-4 w-4 text-verdant-soft" aria-hidden="true" />
                  <span>{hasUserReview ? 'Your Review' : 'Write a review'}</span>
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
