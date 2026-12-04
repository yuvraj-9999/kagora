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
        'aspect-[2/3] w-[132px] overflow-hidden rounded-[4px] border bg-nocturne-surface shadow-[0_18px_38px_-10px_rgba(0,0,0,0.88)] sm:w-[154px] lg:w-[164px]',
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
          sizes="(max-width: 639px) 132px, (max-width: 1023px) 154px, 164px"
          loading={priority ? 'eager' : 'lazy'}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/8"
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
      className="relative flex h-[236px] w-full items-center justify-center sm:h-[272px] lg:h-[288px]"
    >
      <div className="pointer-events-none absolute bottom-3 h-7 w-44 rounded-full bg-black/55 blur-xl transition-all duration-300 group-hover:w-52 group-hover:bg-black/75" />

      {/* Back sleeve plate */}
      <div
        className={cn(
          'absolute z-10 aspect-[2/3] w-[132px] -translate-x-5 translate-y-2.5 rotate-[-8deg] scale-[0.92] rounded-[4px] border border-hairline bg-nocturne-surface/75 shadow-[0_14px_30px_-10px_rgba(0,0,0,0.8)] transition-[transform,border-color] duration-300 sm:w-[154px] lg:w-[164px]',
          DECK_EASE,
          'group-hover:-translate-x-10 group-hover:translate-y-3 group-hover:rotate-[-12deg] group-hover:scale-[0.94] motion-reduce:transition-none motion-reduce:group-hover:-translate-x-5 motion-reduce:group-hover:translate-y-2.5 motion-reduce:group-hover:rotate-[-8deg] motion-reduce:group-hover:scale-[0.92]',
        )}
      />

      {/* Middle sleeve plate */}
      <div
        className={cn(
          'absolute z-20 aspect-[2/3] w-[132px] translate-x-5 translate-y-1.5 rotate-[7deg] scale-[0.95] rounded-[4px] border border-hairline bg-nocturne-elevated/65 shadow-[0_16px_34px_-10px_rgba(0,0,0,0.82)] transition-[transform,border-color] duration-300 sm:w-[154px] lg:w-[164px]',
          DECK_EASE,
          'group-hover:translate-x-10 group-hover:translate-y-2 group-hover:rotate-[11deg] group-hover:scale-[0.96] motion-reduce:transition-none motion-reduce:group-hover:translate-x-5 motion-reduce:group-hover:translate-y-1.5 motion-reduce:group-hover:rotate-[7deg] motion-reduce:group-hover:scale-[0.95]',
        )}
      />

      {/* Front empty album plate */}
      <div
        className={cn(
          'relative z-30 flex aspect-[2/3] w-[132px] flex-col items-center justify-center gap-3 rounded-[4px] border border-hairline-strong bg-nocturne-surface/95 p-5 text-center shadow-[0_20px_42px_-12px_rgba(0,0,0,0.9)] transition-[transform,border-color,box-shadow] duration-300 sm:w-[154px] lg:w-[164px]',
          DECK_EASE,
          accentBorder,
          'group-hover:-translate-y-2 group-hover:scale-[1.03] group-hover:shadow-[0_28px_54px_-14px_rgba(0,0,0,0.95)] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-hover:scale-100',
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
      <div className="relative flex h-[236px] w-full items-center justify-center sm:h-[272px] lg:h-[288px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 h-7 w-40 rounded-full bg-black/55 blur-xl transition-all duration-300 group-hover:w-48 group-hover:bg-black/75"
        />

        {/* Subtle archival sleeve backing behind single poster */}
        <div
          aria-hidden="true"
          className={cn(
            'absolute z-10 aspect-[2/3] w-[132px] translate-x-3.5 translate-y-2 rotate-[6deg] scale-[0.95] rounded-[4px] border border-hairline-strong bg-nocturne-elevated/75 shadow-[0_16px_34px_-12px_rgba(0,0,0,0.85)] transition-[transform,border-color] duration-300 sm:w-[154px] lg:w-[164px]',
            DECK_EASE,
            'group-hover:translate-x-6 group-hover:translate-y-2.5 group-hover:rotate-[9deg] group-hover:scale-[0.96] motion-reduce:transition-none motion-reduce:group-hover:translate-x-3.5 motion-reduce:group-hover:translate-y-2 motion-reduce:group-hover:rotate-[6deg] motion-reduce:group-hover:scale-[0.95]',
          )}
        >
          <div className="absolute inset-2.5 rounded-[2px] border border-hairline" />
        </div>

        <div
          className={cn(
            'relative z-20 rotate-[-1.5deg] transition-[transform,filter] duration-300',
            DECK_EASE,
            'group-hover:-translate-y-2.5 group-hover:rotate-0 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-hover:rotate-[-1.5deg] motion-reduce:group-hover:scale-100',
          )}
        >
          <PosterCardFrame
            movie={first}
            priority
            className={cn(
              'transition-[border-color,box-shadow] duration-300 group-hover:shadow-[0_28px_56px_-14px_rgba(0,0,0,0.95)]',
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
      <div className="relative flex h-[236px] w-full items-center justify-center sm:h-[272px] lg:h-[288px]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 h-7 w-44 rounded-full bg-black/55 blur-xl transition-all duration-300 group-hover:w-52 group-hover:bg-black/75"
        />

        {/* Second recent poster layered behind */}
        <div
          className={cn(
            'absolute z-10 translate-x-5 translate-y-2 rotate-[7deg] scale-[0.94] brightness-[0.82] transition-[transform,filter] duration-300',
            DECK_EASE,
            'group-hover:translate-x-9 group-hover:translate-y-2.5 group-hover:rotate-[11deg] group-hover:scale-[0.96] group-hover:brightness-95 motion-reduce:transition-none motion-reduce:group-hover:translate-x-5 motion-reduce:group-hover:translate-y-2 motion-reduce:group-hover:rotate-[7deg] motion-reduce:group-hover:scale-[0.94]',
          )}
        >
          <PosterCardFrame
            movie={second}
            className="border-hairline transition-[border-color,box-shadow] duration-300"
          />
        </div>

        {/* Most recent poster in front */}
        <div
          className={cn(
            'relative z-20 -translate-x-2.5 rotate-[-2.5deg] transition-[transform,filter] duration-300',
            DECK_EASE,
            'group-hover:-translate-x-3.5 group-hover:-translate-y-2.5 group-hover:rotate-[-3.5deg] group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:-translate-x-2.5 motion-reduce:group-hover:translate-y-0 motion-reduce:group-hover:rotate-[-2.5deg] motion-reduce:group-hover:scale-100',
          )}
        >
          <PosterCardFrame
            movie={first}
            priority
            className={cn(
              'transition-[border-color,box-shadow] duration-300 group-hover:shadow-[0_28px_56px_-14px_rgba(0,0,0,0.95)]',
              frontAccentBorder,
            )}
          />
        </div>
      </div>
    )
  }

  const [first, second, third] = recentPosters

  return (
    <div className="relative flex h-[236px] w-full items-center justify-center sm:h-[272px] lg:h-[288px]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 h-8 w-48 rounded-full bg-black/60 blur-xl transition-all duration-300 group-hover:w-60 group-hover:bg-black/80"
      />

      {/* Third most recent poster (deepest layer, left fan) */}
      <div
        className={cn(
          'absolute z-10 -translate-x-5 translate-y-2.5 rotate-[-8deg] scale-[0.91] brightness-[0.76] transition-[transform,filter] duration-[350ms]',
          DECK_EASE,
          'group-hover:-translate-x-11 group-hover:translate-y-3 group-hover:rotate-[-13deg] group-hover:scale-[0.94] group-hover:brightness-90 motion-reduce:transition-none motion-reduce:group-hover:-translate-x-5 motion-reduce:group-hover:translate-y-2.5 motion-reduce:group-hover:rotate-[-8deg] motion-reduce:group-hover:scale-[0.91]',
        )}
      >
        <PosterCardFrame
          movie={third}
          className="border-hairline transition-[border-color,box-shadow] duration-[350ms] group-hover:shadow-[0_22px_42px_-12px_rgba(0,0,0,0.9)]"
        />
      </div>

      {/* Second most recent poster (middle layer, right fan) */}
      <div
        className={cn(
          'absolute z-20 translate-x-5 translate-y-1.5 rotate-[7deg] scale-[0.95] brightness-[0.86] transition-[transform,filter] duration-[350ms]',
          DECK_EASE,
          'group-hover:translate-x-11 group-hover:translate-y-2 group-hover:rotate-[12deg] group-hover:scale-[0.96] group-hover:brightness-95 motion-reduce:transition-none motion-reduce:group-hover:translate-x-5 motion-reduce:group-hover:translate-y-1.5 motion-reduce:group-hover:rotate-[7deg] motion-reduce:group-hover:scale-[0.95]',
        )}
      >
        <PosterCardFrame
          movie={second}
          className="border-hairline transition-[border-color,box-shadow] duration-[350ms] group-hover:shadow-[0_24px_46px_-12px_rgba(0,0,0,0.9)]"
        />
      </div>

      {/* Most recent poster (front & center hero of the album) */}
      <div
        className={cn(
          'relative z-30 rotate-[-1deg] transition-[transform,filter] duration-[350ms]',
          DECK_EASE,
          'group-hover:-translate-y-2.5 group-hover:rotate-0 group-hover:scale-[1.03] motion-reduce:transition-none motion-reduce:group-hover:translate-y-0 motion-reduce:group-hover:rotate-[-1deg] motion-reduce:group-hover:scale-100',
        )}
      >
        <PosterCardFrame
          movie={first}
          priority
          className={cn(
            'transition-[border-color,box-shadow] duration-[350ms] group-hover:shadow-[0_30px_60px_-14px_rgba(0,0,0,0.95)]',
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
      className="relative flex h-[236px] w-full items-center justify-center sm:h-[272px] lg:h-[288px]"
    >
      <div className="absolute z-10 aspect-[2/3] w-[132px] -translate-x-5 translate-y-2.5 rotate-[-8deg] scale-[0.91] animate-pulse rounded-[4px] border border-hairline bg-nocturne-surface/70 sm:w-[154px] lg:w-[164px]" />
      <div className="absolute z-20 aspect-[2/3] w-[132px] translate-x-5 translate-y-1.5 rotate-[7deg] scale-[0.95] animate-pulse rounded-[4px] border border-hairline bg-nocturne-surface/85 sm:w-[154px] lg:w-[164px]" />
      <div className="relative z-30 aspect-[2/3] w-[132px] rotate-[-1deg] animate-pulse rounded-[4px] border border-hairline-strong bg-nocturne-elevated/80 sm:w-[154px] lg:w-[164px]" />
    </div>
  )
}
