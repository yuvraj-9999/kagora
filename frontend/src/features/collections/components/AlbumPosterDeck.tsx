import { PiFilmSlate, PiHeartStraight } from 'react-icons/pi'
import type { CollectionShelfKind } from '@/features/collections/types/collection.types'
import { CinemaArtworkImage } from '@/features/movies/components/CinemaArtworkImage'
import type { MovieSummary } from '@/features/movies/types/movie.types'
import { cn } from '@/lib/cn'

interface AlbumPosterDeckProps {
  collection: CollectionShelfKind
  movies: MovieSummary[]
}

const DECK_EASE = 'ease-[cubic-bezier(0.22,1,0.36,1)]'
const POSTER_SIZE = 'w-[140px] sm:w-[162px] lg:w-[174px]'
const STAGE_HEIGHT = 'h-[228px] sm:h-[262px] lg:h-[282px]'

function PosterCardFrame({
  movie,
  priority = false,
  className,
}: {
  movie: MovieSummary
  priority?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'aspect-[2/3] overflow-hidden rounded-[4px] border bg-nocturne-surface shadow-[0_20px_40px_-12px_rgba(0,0,0,0.9)]',
        POSTER_SIZE,
        className,
      )}
    >
      <div className="relative h-full w-full">
        <CinemaArtworkImage
          url={movie.posterUrl}
          alt={`${movie.title} poster`}
          title={movie.title}
          year={movie.releaseYear}
          kind="poster"
          size="card"
          sizes="(max-width: 639px) 140px, (max-width: 1023px) 162px, 174px"
          loading={priority ? 'eager' : 'lazy'}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10"
        />
      </div>
    </div>
  )
}

function EmptyAlbumDeck({ collection }: { collection: CollectionShelfKind }) {
  const Icon = collection === 'favorites' ? PiHeartStraight : PiFilmSlate
  const accentBorder =
    collection === 'favorites'
      ? 'group-hover:border-hairline-ember'
      : 'group-hover:border-hairline-verdant'
  const accentText =
    collection === 'favorites' ? 'text-copper/80' : 'text-verdant-soft/80'

  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative flex w-full items-center justify-center [perspective:1000px]',
        STAGE_HEIGHT,
      )}
    >
      <div className="pointer-events-none absolute bottom-1 h-7 w-44 rounded-full bg-black/65 blur-xl transition-all duration-[350ms] group-hover:w-56 group-hover:bg-black/85" />

      {/* Left rear plate */}
      <div
        className={cn(
          'absolute z-10 aspect-[2/3] -translate-x-7 translate-y-2 rotate-[-7deg] scale-[0.94] rounded-[4px] border border-hairline bg-nocturne-surface/80 shadow-[0_16px_34px_-12px_rgba(0,0,0,0.85)] [transform:rotateY(10deg)_translateZ(-18px)] transition-[transform,translate,rotate,scale] duration-[350ms]',
          POSTER_SIZE,
          DECK_EASE,
          'group-hover:-translate-x-12 group-hover:translate-y-2.5 group-hover:rotate-[-11deg] group-hover:scale-[0.96] motion-reduce:transition-none motion-reduce:group-hover:-translate-x-7 motion-reduce:group-hover:translate-y-2 motion-reduce:group-hover:rotate-[-7deg] motion-reduce:group-hover:scale-[0.94]',
        )}
      />

      {/* Right rear plate */}
      <div
        className={cn(
          'absolute z-10 aspect-[2/3] translate-x-7 translate-y-2.5 rotate-[7.5deg] scale-[0.92] rounded-[4px] border border-hairline bg-nocturne-elevated/70 shadow-[0_16px_34px_-12px_rgba(0,0,0,0.85)] [transform:rotateY(-10deg)_translateZ(-26px)] transition-[transform,translate,rotate,scale] duration-[350ms]',
          POSTER_SIZE,
          DECK_EASE,
          'group-hover:translate-x-12 group-hover:translate-y-3 group-hover:rotate-[11.5deg] group-hover:scale-[0.95] motion-reduce:transition-none motion-reduce:group-hover:translate-x-7 motion-reduce:group-hover:translate-y-2.5 motion-reduce:group-hover:rotate-[7.5deg] motion-reduce:group-hover:scale-[0.92]',
        )}
      />

      {/* Straight front empty plate */}
      <div
        className={cn(
          'relative z-30 flex aspect-[2/3] -translate-y-1 flex-col items-center justify-center gap-3 rounded-[4px] border border-hairline-strong bg-nocturne-surface/95 p-5 text-center shadow-[0_24px_48px_-14px_rgba(0,0,0,0.92)] [transform:translateZ(12px)] transition-[transform,translate,scale,border-color,box-shadow] duration-[350ms]',
          POSTER_SIZE,
          DECK_EASE,
          accentBorder,
          'group-hover:-translate-y-3 group-hover:scale-[1.035] group-hover:shadow-[0_32px_62px_-14px_rgba(0,0,0,0.96)] motion-reduce:transition-none motion-reduce:group-hover:-translate-y-1 motion-reduce:group-hover:scale-100',
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-2.5 rounded-[2px] border border-hairline"
        />
        <Icon className={cn('h-7 w-7 transition-transform duration-300 group-hover:scale-105', accentText)} />
        <p className="font-display text-lg leading-tight text-moonstone-secondary">
          {collection === 'favorites' ? 'Awaiting Favourites' : 'Empty Queue'}
        </p>
      </div>
    </div>
  )
}

export function AlbumPosterDeck({ collection, movies }: AlbumPosterDeckProps) {
  const recentPosters = movies.slice(0, 3)
  const frontAccentBorder =
    collection === 'favorites'
      ? 'border-hairline-strong group-hover:border-hairline-ember'
      : 'border-hairline-strong group-hover:border-hairline-verdant'

  if (recentPosters.length === 0) {
    return <EmptyAlbumDeck collection={collection} />
  }

  if (recentPosters.length === 1) {
    const [first] = recentPosters
    return (
      <div
        className={cn(
          'relative flex w-full items-center justify-center [perspective:1000px]',
          STAGE_HEIGHT,
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 h-7 w-40 rounded-full bg-black/65 blur-xl transition-all duration-[350ms] group-hover:w-48 group-hover:bg-black/85"
        />

        {/* Subtle matte album backing behind single poster */}
        <div
          aria-hidden="true"
          className={cn(
            'absolute z-10 aspect-[2/3] translate-x-4 translate-y-2 rotate-[6deg] scale-[0.94] rounded-[4px] border border-hairline-strong bg-nocturne-elevated/75 shadow-[0_18px_36px_-12px_rgba(0,0,0,0.88)] [transform:rotateY(-8deg)_translateZ(-16px)] transition-[transform,translate,rotate,scale] duration-[350ms]',
            POSTER_SIZE,
            DECK_EASE,
            'group-hover:translate-x-7 group-hover:translate-y-2.5 group-hover:rotate-[9.5deg] group-hover:scale-[0.96] motion-reduce:transition-none motion-reduce:group-hover:translate-x-4 motion-reduce:group-hover:translate-y-2 motion-reduce:group-hover:rotate-[6deg] motion-reduce:group-hover:scale-[0.94]',
          )}
        >
          <div className="absolute inset-2.5 rounded-[2px] border border-hairline" />
        </div>

        <div
          className={cn(
            'relative z-30 -translate-y-1 [transform:translateZ(12px)] transition-[transform,translate,scale] duration-[350ms]',
            DECK_EASE,
            'group-hover:-translate-y-3 group-hover:scale-[1.035] motion-reduce:transition-none motion-reduce:group-hover:-translate-y-1 motion-reduce:group-hover:scale-100',
          )}
        >
          <PosterCardFrame
            movie={first}
            priority
            className={cn(
              'transition-[border-color,box-shadow] duration-[350ms] group-hover:shadow-[0_32px_64px_-14px_rgba(0,0,0,0.96)]',
              frontAccentBorder,
            )}
          />
        </div>
      </div>
    )
  }

  if (recentPosters.length === 2) {
    const [first, second] = recentPosters
    return (
      <div
        className={cn(
          'relative flex w-full items-center justify-center [perspective:1000px]',
          STAGE_HEIGHT,
        )}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-1 h-7 w-44 rounded-full bg-black/65 blur-xl transition-all duration-[350ms] group-hover:w-52 group-hover:bg-black/85"
        />

        {/* Rear poster peeking counterclockwise on the left */}
        <div
          className={cn(
            'absolute z-20 -translate-x-6 translate-y-2 rotate-[-7deg] scale-[0.94] brightness-[0.82] [transform:rotateY(10deg)_translateZ(-18px)] transition-[transform,translate,rotate,scale,filter] duration-[350ms]',
            DECK_EASE,
            'group-hover:-translate-x-10 group-hover:translate-y-2.5 group-hover:rotate-[-11deg] group-hover:scale-[0.96] group-hover:brightness-95 motion-reduce:transition-none motion-reduce:group-hover:-translate-x-6 motion-reduce:group-hover:translate-y-2 motion-reduce:group-hover:rotate-[-7deg] motion-reduce:group-hover:scale-[0.94]',
          )}
        >
          <PosterCardFrame
            movie={second}
            className="border-hairline transition-[border-color,box-shadow] duration-[350ms] group-hover:shadow-[0_24px_46px_-12px_rgba(0,0,0,0.92)]"
          />
        </div>

        {/* Front poster straight & elevated */}
        <div
          className={cn(
            'relative z-30 -translate-y-1 [transform:translateZ(12px)] transition-[transform,translate,scale] duration-[350ms]',
            DECK_EASE,
            'group-hover:-translate-y-3 group-hover:scale-[1.035] motion-reduce:transition-none motion-reduce:group-hover:-translate-y-1 motion-reduce:group-hover:scale-100',
          )}
        >
          <PosterCardFrame
            movie={first}
            priority
            className={cn(
              'transition-[border-color,box-shadow] duration-[350ms] group-hover:shadow-[0_32px_64px_-14px_rgba(0,0,0,0.96)]',
              frontAccentBorder,
            )}
          />
        </div>
      </div>
    )
  }

  const [first, second, third] = recentPosters

  return (
    <div
      className={cn(
        'relative flex w-full items-center justify-center [perspective:1000px]',
        STAGE_HEIGHT,
      )}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-1 h-8 w-48 rounded-full bg-black/70 blur-xl transition-all duration-[350ms] group-hover:w-60 group-hover:bg-black/90"
      />

      {/* Left rear poster: slightly rotated counterclockwise */}
      <div
        className={cn(
          'absolute z-20 -translate-x-7 translate-y-2 rotate-[-7deg] scale-[0.94] brightness-[0.82] [transform:rotateY(10deg)_translateZ(-18px)] transition-[transform,translate,rotate,scale,filter] duration-[350ms]',
          DECK_EASE,
          'group-hover:-translate-x-12 group-hover:translate-y-2.5 group-hover:rotate-[-11deg] group-hover:scale-[0.96] group-hover:brightness-95 motion-reduce:transition-none motion-reduce:group-hover:-translate-x-7 motion-reduce:group-hover:translate-y-2 motion-reduce:group-hover:rotate-[-7deg] motion-reduce:group-hover:scale-[0.94]',
        )}
      >
        <PosterCardFrame
          movie={second}
          className="border-hairline transition-[border-color,box-shadow] duration-[350ms] group-hover:shadow-[0_26px_48px_-12px_rgba(0,0,0,0.92)]"
        />
      </div>

      {/* Right rear poster: slightly rotated clockwise */}
      <div
        className={cn(
          'absolute z-10 translate-x-7 translate-y-2.5 rotate-[7.5deg] scale-[0.92] brightness-[0.76] [transform:rotateY(-10deg)_translateZ(-26px)] transition-[transform,translate,rotate,scale,filter] duration-[350ms]',
          DECK_EASE,
          'group-hover:translate-x-12 group-hover:translate-y-3 group-hover:rotate-[11.5deg] group-hover:scale-[0.95] group-hover:brightness-90 motion-reduce:transition-none motion-reduce:group-hover:translate-x-7 motion-reduce:group-hover:translate-y-2.5 motion-reduce:group-hover:rotate-[7.5deg] motion-reduce:group-hover:scale-[0.92]',
        )}
      >
        <PosterCardFrame
          movie={third}
          className="border-hairline transition-[border-color,box-shadow] duration-[350ms] group-hover:shadow-[0_24px_46px_-12px_rgba(0,0,0,0.92)]"
        />
      </div>

      {/* Front poster: straight, prominent and elevated */}
      <div
        className={cn(
          'relative z-30 -translate-y-1 [transform:translateZ(14px)] transition-[transform,translate,scale] duration-[350ms]',
          DECK_EASE,
          'group-hover:-translate-y-3.5 group-hover:scale-[1.035] motion-reduce:transition-none motion-reduce:group-hover:-translate-y-1 motion-reduce:group-hover:scale-100',
        )}
      >
        <PosterCardFrame
          movie={first}
          priority
          className={cn(
            'transition-[border-color,box-shadow] duration-[350ms] group-hover:shadow-[0_34px_66px_-14px_rgba(0,0,0,0.98)]',
            frontAccentBorder,
          )}
        />
      </div>
    </div>
  )
}

export function AlbumPosterDeckSkeleton() {
  return (
    <div
      aria-hidden="true"
      className={cn(
        'relative flex w-full items-center justify-center [perspective:1000px]',
        STAGE_HEIGHT,
      )}
    >
      <div
        className={cn(
          'absolute z-10 aspect-[2/3] translate-x-7 translate-y-2.5 rotate-[7.5deg] scale-[0.92] animate-pulse rounded-[4px] border border-hairline bg-nocturne-surface/70',
          POSTER_SIZE,
        )}
      />
      <div
        className={cn(
          'absolute z-20 aspect-[2/3] -translate-x-7 translate-y-2 rotate-[-7deg] scale-[0.94] animate-pulse rounded-[4px] border border-hairline bg-nocturne-surface/85',
          POSTER_SIZE,
        )}
      />
      <div
        className={cn(
          'relative z-30 aspect-[2/3] -translate-y-1 animate-pulse rounded-[4px] border border-hairline-strong bg-nocturne-elevated/80',
          POSTER_SIZE,
        )}
      />
    </div>
  )
}
