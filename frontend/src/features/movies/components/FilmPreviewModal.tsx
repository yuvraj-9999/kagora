import { useEffect, useId, useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { HiOutlineXMark } from 'react-icons/hi2'
import {
  PiArrowRight,
  PiFilmSlate,
  PiFilmSlateFill,
  PiHeartStraight,
  PiHeartStraightFill,
} from 'react-icons/pi'
import { Button, LinkButton } from '@/components/ui/Button'
import { CinemaArtworkImage } from '@/features/movies/components/CinemaArtworkImage'
import { MovieMetaLine } from '@/features/movies/components/MovieMetaLine'
import type { MovieSummary } from '@/features/movies/types/movie.types'

interface FilmPreviewModalProps {
  movie: MovieSummary | null
  fromCatalogueUrl?: string
  isFavorited: boolean
  isWatchlisted: boolean
  isFavoritePending: boolean
  isWatchlistPending: boolean
  onClose: () => void
  onToggleFavorite: (movie: MovieSummary) => void
  onToggleWatchlist: (movie: MovieSummary) => void
}

export function FilmPreviewModal({
  movie,
  fromCatalogueUrl,
  isFavorited,
  isWatchlisted,
  isFavoritePending,
  isWatchlistPending,
  onClose,
  onToggleFavorite,
  onToggleWatchlist,
}: FilmPreviewModalProps) {
  const prefersReducedMotion = useReducedMotion()
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)
  const previouslyFocusedRef = useRef<HTMLElement | null>(null)
  const titleId = useId()
  const descId = useId()

  useEffect(() => {
    if (!movie) return

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus()
    }, 0)

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(
            'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
          ),
        )
        if (focusables.length === 0) return

        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const active = document.activeElement

        if (event.shiftKey) {
          if (active === first || !dialogRef.current.contains(active)) {
            event.preventDefault()
            last?.focus()
          }
        } else if (active === last || !dialogRef.current.contains(active)) {
          event.preventDefault()
          first?.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocusedRef.current?.focus()
    }
  }, [movie, onClose])

  return (
    <AnimatePresence>
      {movie ? (
        <motion.div
          key="film-preview-backdrop"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-40 flex items-end justify-center bg-nocturne/80 p-4 backdrop-blur-sm sm:items-center sm:p-6"
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descId}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
            }
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-[4px] border border-hairline-strong bg-nocturne-surface shadow-[0_24px_70px_rgba(0,0,0,0.75)]"
          >
            <div className="relative aspect-[16/9] w-full overflow-hidden bg-nocturne">
              <CinemaArtworkImage
                url={movie.backdropUrl ?? movie.posterUrl}
                alt={`${movie.title} still`}
                title={movie.title}
                year={movie.releaseYear}
                kind={movie.backdropUrl ? 'backdrop' : 'poster'}
                size="card"
                loading="eager"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-nocturne-surface via-nocturne-surface/25 to-transparent"
              />
              <button
                ref={closeButtonRef}
                type="button"
                onClick={onClose}
                aria-label="Close film overview"
                className="absolute top-3 right-3 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[4px] border border-hairline-strong bg-nocturne/80 text-moonstone transition-colors hover:border-verdant-soft/50 hover:bg-nocturne-elevated"
              >
                <HiOutlineXMark className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-6 sm:p-8">
              <h2
                id={titleId}
                className="font-display text-3xl leading-[1.08] text-moonstone sm:text-4xl"
              >
                {movie.title}
              </h2>

              {movie.originalTitle && movie.originalTitle !== movie.title ? (
                <p className="mt-1 text-xs text-moonstone-subtle">{movie.originalTitle}</p>
              ) : null}

              <MovieMetaLine
                releaseYear={movie.releaseYear}
                language={movie.language}
                rating={movie.rating}
                showOutOfTen
                className="mt-3"
              />

              <p
                id={descId}
                className="mt-5 text-sm leading-relaxed text-moonstone-secondary"
              >
                {movie.overview?.trim() || 'No synopsis is currently available for this film.'}
              </p>

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-5">
                <div className="flex flex-wrap items-center gap-3">
                  <Button
                    type="button"
                    variant={isFavorited ? 'secondary' : 'primary'}
                    size="md"
                    disabled={isFavoritePending}
                    aria-pressed={isFavorited}
                    onClick={() => onToggleFavorite(movie)}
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
                    onClick={() => onToggleWatchlist(movie)}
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
                </div>

                <LinkButton
                  to={`/movies/${movie.tmdbId}`}
                  state={fromCatalogueUrl ? { fromCatalogue: fromCatalogueUrl } : undefined}
                  onClick={onClose}
                  variant="ghost"
                  size="md"
                  className="border border-hairline-strong"
                >
                  <span>View full details</span>
                  <PiArrowRight className="h-4 w-4 shrink-0 text-verdant-soft" aria-hidden="true" />
                </LinkButton>
              </div>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
