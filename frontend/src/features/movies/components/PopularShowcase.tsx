import { useState } from 'react'
import { HiOutlineChevronLeft, HiOutlineChevronRight } from 'react-icons/hi2'
import {
  FloatingProjectionReel,
  type FloatingProjectionRailState,
} from '@/components/cinematic/FloatingProjectionReel'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { StateFeedback } from '@/components/ui/StateFeedback'
import {
  MoviePosterCard,
  MoviePosterSkeleton,
} from '@/features/movies/components/MoviePosterCard'
import type { MovieSummary } from '@/features/movies/types/movie.types'

interface PopularShowcaseProps {
  movies: MovieSummary[]
  isLoading: boolean
  isError: boolean
  onRetry?: () => void
}

export function PopularShowcase({
  movies,
  isLoading,
  isError,
  onRetry,
}: PopularShowcaseProps) {
  const [railState, setRailState] = useState<FloatingProjectionRailState | null>(null)

  const displayMovies = movies.slice(0, 12)
  const activeMovie = railState ? displayMovies[railState.activeIndex] : undefined

  const railControls =
    !isLoading && !isError && displayMovies.length > 0 && railState ? (
      <div className="flex items-center gap-3">
        <span className="text-xs tabular-nums text-moonstone-subtle">
          {String(railState.activeIndex + 1).padStart(2, '0')} /{' '}
          {String(displayMovies.length).padStart(2, '0')}
        </span>

        <div className="hidden items-center gap-1.5 sm:flex">
          <button
            type="button"
            onClick={railState.scrollPrev}
            disabled={!railState.canScrollLeft}
            aria-label="Previous popular films"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[3px] border border-hairline bg-nocturne/75 text-moonstone-secondary transition-colors hover:border-verdant-soft/50 hover:text-moonstone disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <HiOutlineChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={railState.scrollNext}
            disabled={!railState.canScrollRight}
            aria-label="Next popular films"
            className="inline-flex h-8 w-8 items-center justify-center rounded-[3px] border border-hairline bg-nocturne/75 text-moonstone-secondary transition-colors hover:border-verdant-soft/50 hover:text-moonstone disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <HiOutlineChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    ) : null

  return (
    <section className="relative overflow-x-clip bg-nocturne-surface">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-nocturne to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-nocturne to-transparent"
      />

      <div className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-22 lg:px-12">
        <SectionHeader
          eyebrow="Floating Projection Reel"
          title="Popular Cinema"
          description={
            activeMovie
              ? `Centered frame: ${activeMovie.title}`
              : 'Swipe or step horizontally through widely watched releases.'
          }
          actionLabel="Browse All"
          actionTo="/movies"
          rightSlot={railControls}
        />

        {isLoading ? (
          <div className="no-scrollbar mt-9 flex gap-5 overflow-hidden pt-4 sm:gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <MoviePosterSkeleton
                key={idx}
                className="w-[56vw] shrink-0 sm:w-[216px] lg:w-[218px]"
              />
            ))}
          </div>
        ) : isError ? (
          <StateFeedback
            className="mt-8"
            tone="error"
            eyebrow="Popular Feed"
            title="Unable to load popular films right now"
            onRetry={onRetry}
          />
        ) : displayMovies.length === 0 ? (
          <StateFeedback
            className="mt-8"
            title="No popular films available"
            description="Popular cinema titles will appear here once returned by the archive."
          />
        ) : (
          <div className="mt-6">
            <FloatingProjectionReel
              items={displayMovies}
              getItemKey={(movie) => movie.tmdbId}
              ariaLabel="Popular cinema floating projection reel"
              fadeFromClassName="from-nocturne-surface"
              onStateChange={setRailState}
              renderItem={(movie, { isActive }) => (
                <MoviePosterCard
                  movie={movie}
                  isFeaturedInReel={isActive}
                  sizes="(max-width: 639px) 56vw, 230px"
                />
              )}
            />
          </div>
        )}
      </div>
    </section>
  )
}
