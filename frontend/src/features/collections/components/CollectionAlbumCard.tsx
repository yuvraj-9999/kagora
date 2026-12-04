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
  eyebrow: string
  title: string
  descriptor: string
  movies: MovieSummary[]
  isLoading: boolean
  isError: boolean
  onRetry: () => void
}

export function CollectionAlbumCard({
  collection,
  to,
  indexLabel,
  eyebrow,
  title,
  descriptor,
  movies,
  isLoading,
  isError,
  onRetry,
}: CollectionAlbumCardProps) {
  const count = movies.length
  const countLabel = `${count.toLocaleString()} ${count === 1 ? 'film' : 'films'}`
  const accentText =
    collection === 'favorites' ? 'text-copper' : 'text-verdant-soft'
  const hoverBorder =
    collection === 'favorites'
      ? 'hover:border-hairline-ember'
      : 'hover:border-hairline-verdant'

  if (isLoading) {
    return (
      <div
        aria-label={`Loading ${title} album`}
        className="flex flex-col rounded-[6px] border border-hairline bg-nocturne-surface/45 px-5 pt-7 pb-6 sm:px-8 sm:pt-9 sm:pb-7"
      >
        <AlbumPosterDeckSkeleton />
        <div className="mt-6 space-y-2.5 border-t border-hairline pt-5">
          <div className="h-3 w-28 animate-pulse bg-nocturne-elevated" />
          <div className="h-8 w-44 animate-pulse bg-nocturne-elevated" />
          <div className="h-4 w-56 animate-pulse bg-nocturne-surface" />
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex flex-col justify-between rounded-[6px] border border-hairline border-l-2 border-l-ember bg-nocturne-surface/60 px-6 py-8 sm:px-8">
        <div>
          <p className="text-[11px] font-medium tracking-[0.14em] text-moonstone-subtle uppercase">
            {indexLabel} &middot; {eyebrow}
          </p>
          <h2 className="mt-2 font-display text-3xl text-moonstone sm:text-4xl">
            {title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-moonstone-muted">
            Could not load this collection right now.
          </p>
        </div>

        <div className="mt-8 border-t border-hairline pt-5">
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
        'group relative flex flex-col overflow-hidden rounded-[6px] border border-hairline bg-nocturne-surface/40 px-5 pt-7 pb-6 transition-[transform,border-color,background-color,box-shadow] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:bg-nocturne-surface/65 hover:shadow-[0_24px_48px_-20px_rgba(0,0,0,0.85)] focus-visible:ring-2 focus-visible:ring-verdant-soft focus-visible:outline-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 sm:px-8 sm:pt-9 sm:pb-7',
        hoverBorder,
      )}
    >
      <div className="perspective-[1200px]">
        <AlbumPosterDeck collection={collection} movies={movies} />
      </div>

      <div className="mt-6 border-t border-hairline pt-5">
        <div className="flex items-center justify-between gap-3">
          <p className="text-[11px] font-medium tracking-[0.16em] text-moonstone-muted uppercase">
            <span className={accentText}>{indexLabel}</span>
            <span className="mx-2 text-moonstone-subtle" aria-hidden="true">
              &middot;
            </span>
            <span>{eyebrow}</span>
          </p>

          <span className="text-xs font-medium tracking-[0.06em] text-moonstone-secondary uppercase tabular-nums">
            {countLabel}
          </span>
        </div>

        <div className="mt-2.5 flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-3xl leading-[1.04] text-moonstone transition-colors duration-300 group-hover:text-moonstone sm:text-[2.25rem]">
              {title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-moonstone-secondary">
              {descriptor}
            </p>
          </div>

          <span
            aria-hidden="true"
            className={cn(
              'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-hairline bg-nocturne/70 text-moonstone-secondary transition-[transform,border-color,color] duration-300 group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0',
              collection === 'favorites'
                ? 'group-hover:border-hairline-ember group-hover:text-copper'
                : 'group-hover:border-hairline-verdant group-hover:text-verdant-soft',
            )}
          >
            <PiArrowRight className="h-4 w-4" />
          </span>
        </div>
      </div>
    </Link>
  )
}
