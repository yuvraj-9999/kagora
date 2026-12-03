import { useEffect, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  HiOutlineArrowPath,
  HiOutlineArrowRight,
  HiOutlineChatBubbleLeftRight,
  HiOutlineChevronLeft,
  HiOutlineChevronRight,
  HiOutlinePause,
  HiOutlinePlay,
} from 'react-icons/hi2'
import { Button, LinkButton } from '@/components/ui/Button'
import { CinemaArtworkImage } from '@/features/movies/components/CinemaArtworkImage'
import { MovieMetaLine } from '@/features/movies/components/MovieMetaLine'
import { useMovieDetails } from '@/features/movies/hooks/useMovies'
import { cn } from '@/lib/cn'
import { formatRuntime } from '@/lib/format'
import { resolveTmdbArtwork } from '@/lib/tmdbImage'
import type { MovieSummary } from '@/features/movies/types/movie.types'

interface FeaturedHeroProps {
  featuredMovies: MovieSummary[]
  activeMovie: MovieSummary | undefined
  activeIndex: number
  onSelectIndex: (index: number) => void
  isLoading: boolean
  isError: boolean
  onRetry: () => void
}

const cinemaEase = [0.22, 1, 0.36, 1] as const
const HERO_AUTOPLAY_MS = 7000

export function FeaturedHero({
  featuredMovies,
  activeMovie,
  activeIndex,
  onSelectIndex,
  isLoading,
  isError,
  onRetry,
}: FeaturedHeroProps) {
  const prefersReducedMotion = Boolean(useReducedMotion())
  const [userPaused, setUserPaused] = useState(false)
  const [isInteracting, setIsInteracting] = useState(false)

  const { data: movieDetails } = useMovieDetails(activeMovie?.tmdbId)

  const isAutoplayActive =
    !prefersReducedMotion &&
    !userPaused &&
    !isInteracting &&
    featuredMovies.length > 1

  // Using setTimeout keyed on activeIndex guarantees a full 7s reset after any manual selection
  useEffect(() => {
    if (!isAutoplayActive) return

    const timer = window.setTimeout(() => {
      onSelectIndex((activeIndex + 1) % featuredMovies.length)
    }, HERO_AUTOPLAY_MS)

    return () => window.clearTimeout(timer)
  }, [isAutoplayActive, activeIndex, featuredMovies.length, onSelectIndex])

  if (isLoading) {
    return (
      <section
        aria-label="Loading featured film"
        className="relative flex min-h-[82vh] items-end bg-nocturne-surface/40 pt-[var(--kagora-header-height)] lg:min-h-[86vh]"
      >
        <div className="mx-auto w-full max-w-7xl px-5 py-14 sm:px-8 lg:px-12 lg:py-20">
          <div className="max-w-2xl space-y-5">
            <div className="h-3 w-32 animate-pulse bg-nocturne-elevated" />
            <div className="h-14 w-3/4 animate-pulse bg-nocturne-elevated" />
            <div className="h-5 w-full animate-pulse bg-nocturne-surface" />
            <div className="h-5 w-5/6 animate-pulse bg-nocturne-surface" />
            <div className="flex gap-3 pt-4">
              <div className="h-12 w-44 animate-pulse bg-nocturne-elevated" />
              <div className="h-12 w-48 animate-pulse bg-nocturne-surface" />
            </div>
          </div>
        </div>
      </section>
    )
  }

  if (isError) {
    return (
      <section className="nocturne-atmosphere border-b border-hairline pt-[var(--kagora-header-height)]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="max-w-xl border-l-2 border-ember pl-6">
            <p className="text-[11px] font-medium tracking-[0.14em] text-moonstone-muted uppercase">
              Screening Feed Unavailable
            </p>
            <h1 className="mt-3 font-display text-4xl text-moonstone sm:text-5xl">
              Could not reach the film archive.
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-moonstone-muted sm:text-base">
              Ensure the Kagora backend server is running and try loading today&apos;s
              featured cinema selection again.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Button variant="secondary" size="md" onClick={onRetry}>
                <HiOutlineArrowPath className="h-4 w-4" aria-hidden="true" />
                <span>Retry Connection</span>
              </Button>
              <LinkButton to="/companion" variant="ghost" size="md">
                Open AI Companion
              </LinkButton>
            </div>
          </div>
        </div>
      </section>
    )
  }

  if (!activeMovie) {
    return (
      <section className="nocturne-atmosphere border-b border-hairline pt-[var(--kagora-header-height)]">
        <div className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:px-12 lg:py-28">
          <div className="max-w-xl">
            <h1 className="font-display text-4xl text-moonstone sm:text-5xl">
              Discover cinema at your own pace.
            </h1>
            <p className="mt-4 text-base leading-relaxed text-moonstone-muted">
              No featured films were returned for today&apos;s slate. Explore the
              screening room or ask the companion for recommendations.
            </p>
            <div className="mt-8 flex gap-3">
              <LinkButton to="/movies" variant="primary" size="md">
                Browse Movies
              </LinkButton>
              <LinkButton to="/companion" variant="secondary" size="md">
                Open Companion
              </LinkButton>
            </div>
          </div>
        </div>
      </section>
    )
  }

  const hasBackdrop = Boolean(activeMovie.backdropUrl)
  const ambientThumb = resolveTmdbArtwork(activeMovie.backdropUrl, 'backdrop', 'thumb')
  const directors = movieDetails?.credits?.directors ?? []
  const directorNames = directors.slice(0, 2).map((d) => d.name)
  const runtimeLabel =
    movieDetails?.runtime && movieDetails.runtime > 0
      ? formatRuntime(movieDetails.runtime)
      : null

  const handlePrev = () => {
    onSelectIndex((activeIndex - 1 + featuredMovies.length) % featuredMovies.length)
  }

  const handleNext = () => {
    onSelectIndex((activeIndex + 1) % featuredMovies.length)
  }

  return (
    <div className="relative overflow-x-clip">
      {/* Subtle ambient afterimage color bleed connecting Hero into Trending below */}
      {ambientThumb ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 -bottom-28 h-56 overflow-hidden opacity-25"
        >
          <img
            src={ambientThumb.src}
            alt=""
            decoding="async"
            className="h-full w-full scale-125 object-cover blur-3xl saturate-150 transition-opacity duration-700"
          />
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-nocturne/60 to-nocturne" />
        </div>
      ) : null}

      <section
        aria-label="Featured film"
        onMouseEnter={() => setIsInteracting(true)}
        onMouseLeave={() => setIsInteracting(false)}
        onFocusCapture={() => setIsInteracting(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsInteracting(false)
          }
        }}
        className="relative flex min-h-[82vh] items-end overflow-hidden bg-nocturne pt-[var(--kagora-header-height)] lg:min-h-[88vh]"
      >
        {/* Full-bleed film backdrop */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeMovie.tmdbId}
            initial={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? { opacity: 1 } : { opacity: 0 }}
            transition={{ duration: 0.65, ease: cinemaEase }}
            className="absolute inset-0"
          >
            {hasBackdrop ? (
              <CinemaArtworkImage
                url={activeMovie.backdropUrl}
                alt={`${activeMovie.title} scene still`}
                title={activeMovie.title}
                year={activeMovie.releaseYear}
                kind="backdrop"
                size="hero"
                sizes="100vw"
                loading="eager"
                fetchPriority="high"
                imageClassName="object-cover object-[center_22%]"
              />
            ) : (
              <div className="nocturne-atmosphere h-full w-full" />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Balanced directional scrims: preserve image luminance while protecting copy */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-gradient-to-b from-nocturne/75 via-nocturne/25 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-nocturne via-nocturne/45 via-[38%] to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-nocturne/88 via-nocturne/40 via-[46%] to-transparent lg:from-nocturne/90 lg:via-nocturne/38 lg:via-[45%]"
        />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-5 pt-16 pb-10 sm:px-8 sm:pb-12 lg:px-12 lg:pb-14">
          <div className="flex flex-col justify-between gap-9 lg:flex-row lg:items-end">
            {/* Editorial film identity */}
            <div className="flex flex-col gap-7 sm:flex-row sm:items-end lg:flex-1">
              {!hasBackdrop && activeMovie.posterUrl ? (
                <div className="hidden w-44 shrink-0 overflow-hidden rounded-[4px] border border-hairline-strong shadow-2xl sm:block lg:w-52">
                  <div className="aspect-[2/3]">
                    <CinemaArtworkImage
                      url={activeMovie.posterUrl}
                      alt={`${activeMovie.title} poster`}
                      title={activeMovie.title}
                      year={activeMovie.releaseYear}
                      kind="poster"
                      size="hero"
                      sizes="208px"
                      loading="eager"
                    />
                  </div>
                </div>
              ) : null}

              <motion.div
                key={`copy-${activeMovie.tmdbId}`}
                initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.48, ease: cinemaEase }}
                className="max-w-2xl"
              >
                <div className="flex items-center gap-3">
                  <span className="h-px w-6 bg-verdant-soft" aria-hidden="true" />
                  <span className="text-[11px] font-medium tracking-[0.14em] text-moonstone-secondary uppercase">
                    Featured Today
                  </span>
                </div>

                <h1 className="mt-3.5 font-display text-4xl leading-[1.02] text-moonstone drop-shadow-[0_2px_18px_rgba(10,11,16,0.75)] sm:text-5xl lg:text-[4rem]">
                  {activeMovie.title}
                </h1>

                {movieDetails?.tagline ? (
                  <p className="mt-2.5 font-display text-xl italic text-verdant-soft sm:text-2xl">
                    {movieDetails.tagline}
                  </p>
                ) : null}

                <MovieMetaLine
                  releaseYear={activeMovie.releaseYear}
                  runtimeLabel={runtimeLabel}
                  directors={directorNames}
                  language={activeMovie.language}
                  rating={activeMovie.rating}
                  showOutOfTen
                  className="mt-4 text-moonstone-secondary"
                />

                {activeMovie.overview ? (
                  <p className="mt-5 line-clamp-3 max-w-xl text-sm leading-[1.7] text-moonstone-secondary sm:text-base">
                    {activeMovie.overview}
                  </p>
                ) : null}

                <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
                  <LinkButton
                    to={`/movies?film=${activeMovie.tmdbId}`}
                    variant="primary"
                    size="lg"
                  >
                    <span>Explore This Film</span>
                    <HiOutlineArrowRight className="h-4 w-4" aria-hidden="true" />
                  </LinkButton>

                  <LinkButton
                    to={`/companion?film=${encodeURIComponent(activeMovie.title)}`}
                    variant="secondary"
                    size="lg"
                  >
                    <HiOutlineChatBubbleLeftRight className="h-4 w-4 text-verdant-soft" aria-hidden="true" />
                    <span>Discuss with Companion</span>
                  </LinkButton>
                </div>
              </motion.div>
            </div>

            {/* Miniature film-thumbnail selector & playback controls */}
            {featuredMovies.length > 1 ? (
              <div className="flex flex-col gap-3 lg:items-end">
                <div
                  aria-label="Featured film selector"
                  className="no-scrollbar flex items-end gap-2.5 overflow-x-auto pb-1"
                >
                  {featuredMovies.map((film, idx) => {
                    const isSelected = idx === activeIndex
                    return (
                      <button
                        key={film.tmdbId}
                        type="button"
                        onClick={() => onSelectIndex(idx)}
                        aria-current={isSelected ? 'true' : undefined}
                        aria-label={`Feature ${idx + 1}: ${film.title}`}
                        title={film.title}
                        className={cn(
                          'group relative shrink-0 overflow-hidden rounded-[3px] border text-left transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verdant-soft',
                          isSelected
                            ? 'w-24 border-verdant-soft opacity-100 sm:w-28'
                            : 'w-20 border-hairline-strong opacity-60 hover:border-moonstone-muted/60 hover:opacity-95 sm:w-24',
                        )}
                      >
                        <div className="relative aspect-video w-full bg-nocturne-surface">
                          <CinemaArtworkImage
                            url={film.backdropUrl}
                            alt={`${film.title} preview`}
                            title={film.title}
                            year={film.releaseYear}
                            kind="backdrop"
                            size="thumb"
                            sizes="112px"
                            loading="eager"
                          />

                          <div
                            aria-hidden="true"
                            className="absolute inset-0 bg-gradient-to-t from-nocturne/85 via-nocturne/15 to-transparent"
                          />

                          <span
                            className={cn(
                              'absolute bottom-1 left-1.5 text-[10px] font-medium tabular-nums',
                              isSelected ? 'text-verdant-soft' : 'text-moonstone-secondary',
                            )}
                          >
                            0{idx + 1}
                          </span>
                        </div>

                        {/* Subtle active timer bar */}
                        {isSelected ? (
                          <span
                            aria-hidden="true"
                            className="block h-[2px] w-full bg-nocturne-elevated"
                          >
                            <motion.span
                              key={`bar-${activeMovie.tmdbId}-${String(isAutoplayActive)}`}
                              initial={{ scaleX: isAutoplayActive ? 0 : 1 }}
                              animate={{ scaleX: 1 }}
                              transition={{
                                duration: isAutoplayActive ? HERO_AUTOPLAY_MS / 1000 : 0.25,
                                ease: 'linear',
                              }}
                              style={{ transformOrigin: '0% 50%' }}
                              className="block h-full w-full bg-verdant-soft"
                            />
                          </span>
                        ) : null}
                      </button>
                    )
                  })}
                </div>

                <div className="flex items-center justify-between gap-4 lg:justify-end">
                  <p className="truncate text-xs text-moonstone-muted lg:max-w-[260px]">
                    <span className="text-moonstone-subtle">0{activeIndex + 1} / 0{featuredMovies.length}</span>
                    <span className="mx-2 text-moonstone-subtle" aria-hidden="true">
                      &middot;
                    </span>
                    <span className="text-moonstone-secondary">{activeMovie.title}</span>
                  </p>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handlePrev}
                      aria-label="Previous featured film"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[3px] border border-hairline bg-nocturne/75 text-moonstone-secondary transition-colors hover:border-verdant-soft/45 hover:text-moonstone cursor-pointer"
                    >
                      <HiOutlineChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>

                    {!prefersReducedMotion ? (
                      <button
                        type="button"
                        onClick={() => setUserPaused((prev) => !prev)}
                        aria-label={userPaused ? 'Resume featured rotation' : 'Pause featured rotation'}
                        aria-pressed={userPaused}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-[3px] border border-hairline bg-nocturne/75 text-moonstone-secondary transition-colors hover:border-verdant-soft/45 hover:text-moonstone cursor-pointer"
                      >
                        {userPaused ? (
                          <HiOutlinePlay className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <HiOutlinePause className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </button>
                    ) : null}

                    <button
                      type="button"
                      onClick={handleNext}
                      aria-label="Next featured film"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-[3px] border border-hairline bg-nocturne/75 text-moonstone-secondary transition-colors hover:border-verdant-soft/45 hover:text-moonstone cursor-pointer"
                    >
                      <HiOutlineChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </section>
    </div>
  )
}
