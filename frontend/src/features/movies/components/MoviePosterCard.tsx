import { Link } from 'react-router'
import { CinemaArtworkImage } from '@/features/movies/components/CinemaArtworkImage'
import { MovieMetaLine } from '@/features/movies/components/MovieMetaLine'
import { cn } from '@/lib/cn'
import type { MovieSummary } from '@/features/movies/types/movie.types'

interface MoviePosterCardProps {
  movie: MovieSummary
  sizes?: string
  isFeaturedInReel?: boolean
  className?: string
}

export function MoviePosterCard({
  movie,
  sizes = '(max-width: 639px) 46vw, (max-width: 1023px) 28vw, 220px',
  isFeaturedInReel = false,
  className,
}: MoviePosterCardProps) {
  return (
    <Link
      to={`/movies?film=${movie.tmdbId}`}
      className={cn('group block focus-visible:outline-none', className)}
    >
      <div
        className={cn(
          'relative aspect-[2/3] overflow-hidden rounded-[4px] border bg-nocturne-surface transition-[border-color,box-shadow] duration-300 group-hover:border-hairline-verdant group-focus-visible:ring-2 group-focus-visible:ring-verdant-soft',
          isFeaturedInReel
            ? 'border-verdant-soft/45 shadow-[0_24px_48px_-16px_rgba(0,0,0,0.85),0_0_28px_-12px_rgba(143,180,168,0.22)]'
            : 'border-hairline',
        )}
      >
        <CinemaArtworkImage
          url={movie.posterUrl}
          alt={`${movie.title} poster`}
          title={movie.title}
          year={movie.releaseYear}
          kind="poster"
          size="card"
          sizes={sizes}
          loading="lazy"
          imageClassName="group-hover:scale-[1.035]"
        />

        {/* Restrained hover-only vignette; keeps poster artwork clear at rest */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-nocturne/75 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      </div>

      <div className="mt-3">
        <h3
          className={cn(
            'line-clamp-1 font-sans text-sm font-medium transition-colors duration-200 group-hover:text-verdant-soft',
            isFeaturedInReel ? 'text-moonstone' : 'text-moonstone-secondary',
          )}
        >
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

export function MoviePosterSkeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={className}>
      <div className="aspect-[2/3] animate-pulse rounded-[4px] border border-hairline bg-nocturne-surface" />
      <div className="mt-3 h-4 w-4/5 animate-pulse bg-nocturne-elevated" />
      <div className="mt-1.5 h-3 w-2/5 animate-pulse bg-nocturne-surface" />
    </div>
  )
}
