import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { SectionRule } from '@/components/ui/SectionRule'
import { StateFeedback } from '@/components/ui/StateFeedback'
import { CinemaArtworkImage } from '@/features/movies/components/CinemaArtworkImage'
import { MovieMetaLine } from '@/features/movies/components/MovieMetaLine'
import { MoviePosterSkeleton } from '@/features/movies/components/MoviePosterCard'
import type { MovieSummary } from '@/features/movies/types/movie.types'
import type {
  CreditRoleLabel,
  MergedPersonCredit,
  PersonCreditsResponse,
} from '@/features/people/types/person.types'
import { cn } from '@/lib/cn'

type CreditCategory = 'all' | 'cast' | 'crew'
type CreditSort = 'newest' | 'oldest' | 'rating'

interface PersonFilmographySectionProps {
  personId: number
  personName: string
  credits: PersonCreditsResponse | undefined
  isLoading: boolean
  isError: boolean
  onRetry: () => void
}

function deduplicateMovies(movies: MovieSummary[]): MovieSummary[] {
  const seen = new Set<number>()
  return movies.filter((item) => {
    if (!item.tmdbId || seen.has(item.tmdbId)) return false
    seen.add(item.tmdbId)
    return true
  })
}

function mergeCredits(
  cast: MovieSummary[],
  crew: MovieSummary[],
): MergedPersonCredit[] {
  const map = new Map<number, MergedPersonCredit>()

  const upsert = (movie: MovieSummary, role: CreditRoleLabel) => {
    if (!movie.tmdbId) return
    const existing = map.get(movie.tmdbId)
    if (!existing) {
      map.set(movie.tmdbId, { ...movie, roles: [role] })
      return
    }
    if (!existing.roles.includes(role)) {
      existing.roles.push(role)
    }
  }

  for (const movie of cast) upsert(movie, 'Cast')
  for (const movie of crew) upsert(movie, 'Crew')

  return Array.from(map.values())
}

function getReleaseTimestamp(movie: MovieSummary): number | null {
  if (movie.releaseDate) {
    const parsed = Date.parse(movie.releaseDate)
    if (!Number.isNaN(parsed)) return parsed
  }
  if (typeof movie.releaseYear === 'number' && movie.releaseYear > 0) {
    return Date.UTC(movie.releaseYear, 0, 1)
  }
  return null
}

function sortCredits<T extends MovieSummary>(items: T[], sort: CreditSort): T[] {
  return [...items].sort((a, b) => {
    if (sort === 'rating') {
      const ratingDiff = (b.rating ?? 0) - (a.rating ?? 0)
      if (ratingDiff !== 0) return ratingDiff
    }

    const timeA = getReleaseTimestamp(a)
    const timeB = getReleaseTimestamp(b)

    if (timeA === null && timeB === null) {
      return a.title.localeCompare(b.title)
    }
    if (timeA === null) return 1
    if (timeB === null) return -1

    return sort === 'oldest' ? timeA - timeB : timeB - timeA
  })
}

export function PersonFilmographySection({
  personId,
  personName,
  credits,
  isLoading,
  isError,
  onRetry,
}: PersonFilmographySectionProps) {
  const [category, setCategory] = useState<CreditCategory>('all')
  const [sort, setSort] = useState<CreditSort>('newest')

  const castCredits = useMemo(
    () => deduplicateMovies(credits?.cast ?? []),
    [credits?.cast],
  )
  const crewCredits = useMemo(
    () => deduplicateMovies(credits?.crew ?? []),
    [credits?.crew],
  )
  const allCredits = useMemo(
    () => mergeCredits(castCredits, crewCredits),
    [castCredits, crewCredits],
  )

  const displayedCredits = useMemo<MergedPersonCredit[]>(() => {
    const source: MergedPersonCredit[] =
      category === 'cast'
        ? castCredits.map((m) => ({ ...m, roles: ['Cast'] }))
        : category === 'crew'
          ? crewCredits.map((m) => ({ ...m, roles: ['Crew'] }))
          : allCredits

    return sortCredits(source, sort)
  }, [category, sort, castCredits, crewCredits, allCredits])

  const categoryTabs: { value: CreditCategory; label: string; count: number }[] = [
    { value: 'all', label: 'All Credits', count: allCredits.length },
    { value: 'cast', label: 'Acting', count: castCredits.length },
    { value: 'crew', label: 'Crew', count: crewCredits.length },
  ]

  return (
    <section
      aria-labelledby="person-filmography-heading"
      className="mx-auto max-w-7xl border-t border-hairline px-5 py-14 sm:px-8 lg:px-12"
    >
      <SectionRule index="II." label="Filmography" />

      <div className="mt-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h2
            id="person-filmography-heading"
            className="font-display text-3xl text-moonstone sm:text-4xl"
          >
            Selected &amp; Complete Works
          </h2>
          <p className="mt-2 text-sm text-moonstone-muted">
            Feature film appearances and crew contributions recorded for {personName}.
          </p>
        </div>

        {!isLoading && !isError && allCredits.length > 0 ? (
          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Filter credits by role"
              className="inline-flex flex-wrap items-center gap-1 rounded-[4px] border border-hairline-strong bg-nocturne-surface/85 p-1"
            >
              {categoryTabs.map((tab) => {
                const active = category === tab.value
                return (
                  <button
                    key={tab.value}
                    type="button"
                    aria-pressed={active}
                    disabled={tab.count === 0 && !active}
                    onClick={() => setCategory(tab.value)}
                    className={cn(
                      'inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[3px] px-3 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-40',
                      active
                        ? 'bg-verdant text-moonstone'
                        : 'text-moonstone-muted hover:text-moonstone',
                    )}
                  >
                    <span>{tab.label}</span>
                    <span className="text-[11px] tabular-nums opacity-75">
                      ({tab.count})
                    </span>
                  </button>
                )
              })}
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="filmography-sort" className="sr-only">
                Sort filmography
              </label>
              <select
                id="filmography-sort"
                value={sort}
                onChange={(event) => setSort(event.target.value as CreditSort)}
                className="min-h-[42px] cursor-pointer rounded-[4px] border border-hairline-strong bg-nocturne-surface px-3 text-xs font-medium text-moonstone-secondary transition-colors focus:border-verdant-soft focus:outline-none"
              >
                <option value="newest">Most recent first</option>
                <option value="oldest">Oldest first</option>
                <option value="rating">Highest rated</option>
              </select>
            </div>
          </div>
        ) : null}
      </div>

      <div className="mt-8">
        {isLoading ? (
          <div
            aria-label="Loading filmography"
            className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5"
          >
            {Array.from({ length: 10 }, (_, idx) => (
              <MoviePosterSkeleton key={idx} />
            ))}
          </div>
        ) : isError ? (
          <StateFeedback
            tone="error"
            eyebrow="Credits Unavailable"
            title="Could not load filmography"
            description="Movie credits for this artist could not be retrieved right now."
            onRetry={onRetry}
          />
        ) : allCredits.length === 0 ? (
          <StateFeedback
            eyebrow="Empty Filmography"
            title="No movie credits recorded"
            description={`No feature film credits are currently available for ${personName}.`}
          />
        ) : displayedCredits.length === 0 ? (
          <StateFeedback
            eyebrow="No Credits in Category"
            title={`No ${category === 'cast' ? 'acting' : 'crew'} credits found`}
            description="Switch to All Credits above to view the remaining filmography."
          />
        ) : (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
            {displayedCredits.map((movie) => (
              <Link
                key={movie.tmdbId}
                to={`/movies/${movie.tmdbId}`}
                state={{
                  fromPerson: {
                    to: `/people/${personId}`,
                    name: personName,
                  },
                }}
                className="group block focus-visible:outline-none"
              >
                <div className="relative aspect-[2/3] overflow-hidden rounded-[4px] border border-hairline bg-nocturne-surface transition-[border-color] duration-300 group-hover:border-hairline-verdant group-focus-visible:ring-2 group-focus-visible:ring-verdant-soft">
                  <CinemaArtworkImage
                    url={movie.posterUrl}
                    alt={`${movie.title} poster`}
                    title={movie.title}
                    year={movie.releaseYear}
                    kind="poster"
                    size="card"
                    sizes="(max-width: 639px) 46vw, (max-width: 1023px) 30vw, (max-width: 1279px) 22vw, 18vw"
                    loading="lazy"
                    imageClassName="group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                  />

                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-nocturne/75 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  />
                </div>

                <div className="mt-3">
                  <h3 className="line-clamp-1 font-sans text-sm font-medium text-moonstone transition-colors duration-200 group-hover:text-verdant-soft">
                    {movie.title}
                  </h3>

                  <MovieMetaLine
                    releaseYear={movie.releaseYear}
                    language={movie.language}
                    rating={movie.rating}
                    className="mt-1"
                  />

                  {category === 'all' ? (
                    <p className="mt-1 text-[11px] font-medium tracking-[0.06em] text-moonstone-subtle uppercase">
                      {movie.roles.join(' & ')}
                    </p>
                  ) : null}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
