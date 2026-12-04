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

  if (isLoading) {
    return (
      <div aria-label={`Loading ${title} album`} className="flex flex-col items-center">
        <AlbumPosterDeckSkeleton />
        <div className="mt-5 flex flex-col items-center space-y-2">
          <div className="h-3 w-20 animate-pulse bg-nocturne-elevated" />
          <div className="h-8 w-36 animate-pulse bg-nocturne-elevated" />
          <div className="h-4 w-48 animate-pulse bg-nocturne-surface" />
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="flex flex-col items-center py-8 text-center">
        <p className="text-[11px] font-medium tracking-[0.16em] text-moonstone-subtle uppercase">
          {indexLabel} &middot; {title}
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
      className="group flex flex-col items-center rounded-[4px] py-2 focus-visible:ring-2 focus-visible:ring-verdant-soft/75 focus-visible:ring-offset-8 focus-visible:ring-offset-nocturne focus-visible:outline-none"
    >
      <AlbumPosterDeck collection={collection} movies={movies} />

      <div className="mt-5 flex flex-col items-center text-center">
        <p className="text-[11px] font-medium tracking-[0.16em] text-moonstone-muted uppercase tabular-nums">
          <span className={accentText}>{indexLabel}</span>
          <span className="mx-2 text-moonstone-subtle" aria-hidden="true">
            &middot;
          </span>
          <span>{countLabel}</span>
        </p>

        <div className="mt-1.5 inline-flex items-center gap-2.5">
          <h2 className="font-display text-3xl leading-[1.05] text-moonstone transition-colors duration-300 sm:text-[2.25rem]">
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
