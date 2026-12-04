import { Link } from 'react-router'
import { HiOutlineArrowPath } from 'react-icons/hi2'
import { PiArrowRight } from 'react-icons/pi'
import { Button } from '@/components/ui/Button'
import {
  AlbumPosterDeck,
  AlbumPosterDeckSkeleton,
} from '@/features/collections/components/AlbumPosterDeck'
import type { CollectionShelfKind } from '@/features/collections/types/collection.types'
import type { MovieSummary } from '@/features/movies/types/movie.types'
import { cn } from '@/lib/cn'

interface CollectionAlbumCardProps {
  collection: CollectionShelfKind
  to: string
  indexLabel: string
  volumeLabel: string
  title: string
  descriptor: string
  movies: MovieSummary[]
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  className?: string
}

const AMBIENT_LIGHT_STYLES: Record<CollectionShelfKind, string> = {
  favorites:
    'radial-gradient(ellipse 66% 60% at 44% 48%, rgba(216, 165, 120, 0.085), transparent 68%), radial-gradient(ellipse 76% 68% at 62% 58%, rgba(26, 48, 82, 0.24), transparent 72%)',
  watchlist:
    'radial-gradient(ellipse 66% 60% at 56% 46%, rgba(94, 39, 36, 0.14), transparent 68%), radial-gradient(ellipse 76% 68% at 40% 60%, rgba(44, 58, 72, 0.2), transparent 72%)',
}

export function CollectionAlbumCard({
  collection,
  to,
  indexLabel,
  volumeLabel,
  title,
  descriptor,
  movies,
  isLoading,
  isError,
  onRetry,
  className,
}: CollectionAlbumCardProps) {
  const count = movies.length
  const countLabel = `${count.toLocaleString()} ${count === 1 ? 'film' : 'films'}`
  const accentText =
    collection === 'favorites' ? 'text-copper' : 'text-verdant-soft'
  const romanValue = collection === 'favorites' ? 'I' : 'II'

  if (isLoading) {
    return (
      <div
        aria-label={`Loading ${title} album`}
        className={cn('flex flex-col items-center', className)}
      >
        <AlbumPosterDeckSkeleton />
        <div className="mt-4 flex flex-col items-center space-y-2">
          <div className="h-3 w-28 animate-pulse bg-nocturne-elevated" />
          <div className="h-8 w-36 animate-pulse bg-nocturne-elevated" />
          <div className="h-4 w-48 animate-pulse bg-nocturne-surface" />
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className={cn('flex flex-col items-center py-8 text-center', className)}>
        <p className="text-[11px] font-medium tracking-[0.16em] text-moonstone-subtle uppercase">
          {indexLabel} &middot; {volumeLabel}
        </p>
        <h2 className="mt-2 font-display text-3xl text-moonstone sm:text-4xl">
          {title}
        </h2>
        <p className="mt-2 max-w-xs text-sm text-moonstone-muted">
          Could not load this collection right now.
        </p>
        <div className="mt-5">
          <Button variant="secondary" size="sm" onClick={onRetry}>
            <HiOutlineArrowPath className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Retry {title}</span>
          </Button>
        </div>
      </div>
    )
  }

  return (
    <Link
      to={to}
      aria-label={`Open ${title} collection (${countLabel}) — ${descriptor}`}
      className={cn(
        'group relative flex flex-col items-center rounded-[4px] py-2 focus-visible:ring-2 focus-visible:ring-verdant-soft/75 focus-visible:ring-offset-8 focus-visible:ring-offset-nocturne focus-visible:outline-none',
        className,
      )}
    >
      {/* Subtle, boundary-free atmospheric lighting behind each album */}
      <div
        aria-hidden="true"
        style={{ backgroundImage: AMBIENT_LIGHT_STYLES[collection] }}
        className="pointer-events-none absolute -inset-x-10 -top-10 bottom-2 z-0 opacity-90 transition-opacity duration-500 group-hover:opacity-100"
      />

      {/* Oversized low-opacity editorial Roman numeral */}
      <span
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute z-0 select-none font-display text-[11.5rem] leading-none font-normal tracking-[-0.04em] transition-colors duration-500 sm:text-[14rem] lg:text-[16.5rem]',
          collection === 'favorites'
            ? '-top-4 left-2 text-copper/[0.065] group-hover:text-copper/[0.1] sm:left-4 lg:left-0'
            : '-top-3 right-1 text-moonstone/[0.05] group-hover:text-verdant-soft/[0.085] sm:right-3 lg:right-0',
        )}
      >
        {romanValue}
      </span>

      <div className="relative z-10 w-full">
        <AlbumPosterDeck collection={collection} movies={movies} />
      </div>

      <div className="relative z-10 mt-4 flex flex-col items-center text-center">
        <div className="inline-flex flex-wrap items-center justify-center gap-2.5 text-[10px] font-medium tracking-[0.16em] text-moonstone-subtle uppercase">
          <span className={accentText}>{indexLabel}</span>
          <span>{volumeLabel}</span>
          <span className="h-px w-5 bg-hairline-strong" aria-hidden="true" />
          <span className="text-moonstone-muted tabular-nums">{countLabel}</span>
        </div>

        <div className="mt-2 inline-flex items-center gap-2.5">
          <h2 className="font-display text-3xl leading-[1.04] text-moonstone transition-colors duration-300 sm:text-[2.4rem]">
            {title}
          </h2>
          <PiArrowRight
            aria-hidden="true"
            className={cn(
              'h-4 w-4 translate-y-[1px] text-moonstone-muted transition-[transform,color] duration-300 group-hover:translate-x-1 motion-reduce:group-hover:translate-x-0',
              collection === 'favorites'
                ? 'group-hover:text-copper'
                : 'group-hover:text-verdant-soft',
            )}
          />
        </div>

        <p className="mt-1 text-sm text-moonstone-secondary transition-colors duration-300 group-hover:text-moonstone">
          {descriptor}
        </p>
      </div>
    </Link>
  )
}
