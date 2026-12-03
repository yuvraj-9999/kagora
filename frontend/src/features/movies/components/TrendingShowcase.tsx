import { Link } from 'react-router'
import { motion, useReducedMotion } from 'motion/react'
import { HiOutlineArrowRight } from 'react-icons/hi2'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { StateFeedback } from '@/components/ui/StateFeedback'
import { CinemaArtworkImage } from '@/features/movies/components/CinemaArtworkImage'
import { MovieMetaLine } from '@/features/movies/components/MovieMetaLine'
import {
  MoviePosterCard,
  MoviePosterSkeleton,
} from '@/features/movies/components/MoviePosterCard'
import type { MovieSummary } from '@/features/movies/types/movie.types'

interface TrendingShowcaseProps {
  movies: MovieSummary[]
  leadMovie?: MovieSummary
  isLoading: boolean
  isError: boolean
}

const cinemaEase = [0.22, 1, 0.36, 1] as const

export function TrendingShowcase({
  movies,
  leadMovie: leadMovieProp,
  isLoading,
  isError,
}: TrendingShowcaseProps) {
  const prefersReducedMotion = Boolean(useReducedMotion())

  if (isError) {
    return null
  }

  const leadMovie =
    leadMovieProp ??
    movies.find((movie) => Boolean(movie.backdropUrl)) ??
    movies[0]

  const gridMovies = movies
    .filter((movie) => movie.tmdbId !== leadMovie?.tmdbId)
    .slice(0, 6)

  return (
    <section className="relative mx-auto max-w-7xl px-5 py-16 sm:px-8 sm:py-22 lg:px-12">
      <SectionHeader
        eyebrow="In Circulation"
        title="Trending Today"
        actionLabel="Full Screening Room"
        actionTo="/movies"
      />

      {isLoading ? (
        <div className="mt-9 grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="aspect-[16/10] animate-pulse rounded-[4px] border border-hairline bg-nocturne-surface" />
            <div className="mt-4 h-7 w-2/3 animate-pulse bg-nocturne-elevated" />
            <div className="mt-2 h-4 w-full animate-pulse bg-nocturne-surface" />
            <div className="mt-1.5 h-4 w-4/5 animate-pulse bg-nocturne-surface" />
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-8 sm:grid-cols-3 lg:col-span-7">
            {Array.from({ length: 6 }).map((_, idx) => (
              <MoviePosterSkeleton key={idx} />
            ))}
          </div>
        </div>
      ) : movies.length === 0 ? (
        <StateFeedback
          className="mt-8"
          title="No trending films available right now"
          description="Check back shortly or explore popular cinema below."
        />
      ) : (
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.12 }}
          transition={{ duration: 0.55, ease: cinemaEase }}
          className="mt-9 grid gap-10 lg:grid-cols-12 lg:items-start lg:gap-10"
        >
          {/* Asymmetric Lead Curator Selection */}
          {leadMovie ? (
            <div className="lg:col-span-5">
              <Link
                to={`/movies?film=${leadMovie.tmdbId}`}
                className="group relative block overflow-hidden rounded-[4px] border border-hairline bg-nocturne-surface/65 p-4 transition-[border-color,background-color] duration-300 hover:border-hairline-verdant hover:bg-nocturne-surface/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-verdant-soft sm:p-5"
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full bg-verdant/20 blur-3xl transition-opacity duration-500 group-hover:opacity-90"
                />

                <div className="relative mb-3.5 flex items-center justify-between text-[11px] font-medium tracking-[0.12em] text-verdant-soft uppercase">
                  <span>Curator&apos;s Spotlight</span>
                  <span className="text-moonstone-subtle">01</span>
                </div>

                {leadMovie.backdropUrl ? (
                  <div className="relative aspect-[16/10] overflow-hidden rounded-[3px] bg-nocturne">
                    <CinemaArtworkImage
                      url={leadMovie.backdropUrl}
                      alt={`${leadMovie.title} scene still`}
                      title={leadMovie.title}
                      year={leadMovie.releaseYear}
                      kind="backdrop"
                      size="still"
                      sizes="(max-width: 1023px) 90vw, 440px"
                      loading="lazy"
                      imageClassName="group-hover:scale-[1.03]"
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-nocturne/70 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    />
                  </div>
                ) : (
                  <div className="mx-auto w-full max-w-[240px] aspect-[2/3] overflow-hidden rounded-[3px] bg-nocturne lg:mx-0">
                    <CinemaArtworkImage
                      url={leadMovie.posterUrl}
                      alt={`${leadMovie.title} poster`}
                      title={leadMovie.title}
                      year={leadMovie.releaseYear}
                      kind="poster"
                      size="hero"
                      sizes="240px"
                      loading="lazy"
                      imageClassName="group-hover:scale-[1.03]"
                    />
                  </div>
                )}

                <div className="relative mt-5">
                  <MovieMetaLine
                    releaseYear={leadMovie.releaseYear}
                    language={leadMovie.language}
                    rating={leadMovie.rating}
                  />

                  <h3 className="mt-2 font-display text-3xl leading-[1.08] text-moonstone transition-colors duration-200 group-hover:text-verdant-soft">
                    {leadMovie.title}
                  </h3>

                  {leadMovie.overview ? (
                    <p className="mt-2.5 line-clamp-3 text-sm leading-relaxed text-moonstone-muted">
                      {leadMovie.overview}
                    </p>
                  ) : null}

                  <span className="mt-4 inline-flex items-center gap-2 text-xs font-medium text-moonstone-secondary transition-colors group-hover:text-verdant-soft">
                    <span>Open film dossier</span>
                    <HiOutlineArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </span>
                </div>
              </Link>
            </div>
          ) : null}

          {/* Companion 6-poster gallery */}
          <div className="grid grid-cols-2 gap-x-5 gap-y-9 sm:grid-cols-3 lg:col-span-7">
            {gridMovies.map((movie) => (
              <MoviePosterCard key={movie.tmdbId} movie={movie} />
            ))}
          </div>
        </motion.div>
      )}
    </section>
  )
}
