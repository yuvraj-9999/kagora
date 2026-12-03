import { Link } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { CinemaArtworkImage } from '@/features/movies/components/CinemaArtworkImage'
import { MovieMetaLine } from '@/features/movies/components/MovieMetaLine'
import {
  MoviePosterCard,
  MoviePosterSkeleton,
} from '@/features/movies/components/MoviePosterCard'
import { useMovieRecommendations } from '@/features/movies/hooks/useMovies'
import type { MovieSummary } from '@/features/movies/types/movie.types'

interface EchoesSectionProps {
  seedMovie: MovieSummary | undefined
}

const cinemaEase = [0.22, 1, 0.36, 1] as const

function RecommendationStillCard({ movie }: { movie: MovieSummary }) {
  return (
    <Link
      to={`/movies?film=${movie.tmdbId}`}
      className="group block focus-visible:outline-none"
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-[4px] border border-hairline bg-nocturne-surface transition-colors duration-300 group-hover:border-hairline-verdant group-focus-visible:ring-2 group-focus-visible:ring-verdant-soft">
        <CinemaArtworkImage
          url={movie.backdropUrl}
          alt={`${movie.title} still`}
          title={movie.title}
          year={movie.releaseYear}
          kind="backdrop"
          size="still"
          sizes="(max-width: 639px) 92vw, (max-width: 1023px) 46vw, 290px"
          loading="lazy"
          imageClassName="group-hover:scale-[1.03]"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-nocturne/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      </div>

      <div className="mt-3">
        <h3 className="line-clamp-1 font-display text-xl text-moonstone transition-colors duration-200 group-hover:text-verdant-soft">
          {movie.title}
        </h3>
        <MovieMetaLine
          releaseYear={movie.releaseYear}
          language={movie.language}
          rating={movie.rating}
          className="mt-1"
        />
      </div>
    </Link>
  )
}

export function EchoesSection({ seedMovie }: EchoesSectionProps) {
  const prefersReducedMotion = Boolean(useReducedMotion())
  const { data, isLoading, isError } = useMovieRecommendations(seedMovie?.tmdbId)

  if (!seedMovie || isError) {
    return null
  }

  const allRecommendations = data?.movies ?? []
  const backdropRecommendations = allRecommendations.filter((m) =>
    Boolean(m.backdropUrl),
  )

  if (!isLoading && allRecommendations.length === 0) {
    return null
  }

  // Render widescreen 16:10 frames only when genuine landscape backdropUrl artwork exists;
  // otherwise present recommendations in natural 2:3 portrait poster frames.
  const useWidescreenLayout = backdropRecommendations.length >= 2

  return (
    <section className="relative bg-nocturne">
      <div className="mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-22 lg:px-12">
        <SectionHeader
          eyebrow="Connected Frames"
          title={
            <>
              If You Were Drawn to{' '}
              <span className="italic text-moonstone-secondary">
                {seedMovie.title}
              </span>
            </>
          }
          description={`Related cinema orbiting the atmosphere and sensibility of ${seedMovie.title}.`}
        />

        {isLoading ? (
          <div className="mt-9 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} aria-hidden="true">
                <div className="aspect-[16/10] animate-pulse rounded-[4px] border border-hairline bg-nocturne-surface" />
                <div className="mt-3 h-5 w-3/4 animate-pulse bg-nocturne-elevated" />
                <div className="mt-1.5 h-3 w-1/3 animate-pulse bg-nocturne-surface" />
              </div>
            ))}
          </div>
        ) : (
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.12 }}
            transition={{ duration: 0.55, ease: cinemaEase }}
          >
            {useWidescreenLayout ? (
              <div className="mt-9 grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
                {backdropRecommendations.slice(0, 4).map((movie) => (
                  <RecommendationStillCard key={movie.tmdbId} movie={movie} />
                ))}
              </div>
            ) : (
              <div className="mt-9 grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:grid-cols-5">
                {allRecommendations.length > 0
                  ? allRecommendations.slice(0, 5).map((movie) => (
                      <MoviePosterCard key={movie.tmdbId} movie={movie} />
                    ))
                  : Array.from({ length: 5 }).map((_, idx) => (
                      <MoviePosterSkeleton key={idx} />
                    ))}
              </div>
            )}
          </motion.div>
        )}
      </div>
    </section>
  )
}
