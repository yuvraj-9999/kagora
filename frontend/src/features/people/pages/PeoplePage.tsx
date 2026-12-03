import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router'
import {
  HiOutlineArrowRight,
  HiOutlineMagnifyingGlass,
  HiOutlineXMark,
} from 'react-icons/hi2'
import { Button } from '@/components/ui/Button'
import { SectionRule } from '@/components/ui/SectionRule'
import { StateFeedback } from '@/components/ui/StateFeedback'
import { CataloguePagination } from '@/features/movies/components/CataloguePagination'
import { useMovieDetails, useTrendingMovies } from '@/features/movies/hooks/useMovies'
import {
  PersonPortraitCard,
  PersonPortraitSkeleton,
} from '@/features/people/components/PersonPortraitCard'
import { useSearchPeople } from '@/features/people/hooks/usePeople'
import { cn } from '@/lib/cn'

function parsePageParam(rawPage: string | null): number {
  if (!rawPage) return 1
  const parsed = Number.parseInt(rawPage, 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1
}

interface SpotlightArtist {
  id: number
  name: string
  profileUrl: string | null
  roleLabel: string
}

export function PeoplePage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()

  const urlQuery = searchParams.get('q') ?? ''
  const page = parsePageParam(searchParams.get('page'))

  const [searchDraft, setSearchDraft] = useState(urlQuery)
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery)
  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery)
    setSearchDraft(urlQuery)
  }

  const trimmedActiveQuery = urlQuery.trim()
  const isSearchMode = trimmedActiveQuery.length > 0

  const searchQuery = useSearchPeople(urlQuery, page)

  // Backend has no /people/popular or /people/trending endpoint; when search is empty,
  // surface real directors, writers, and cast from today's top trending film.
  const trendingMoviesQuery = useTrendingMovies(1)
  const spotlightMovie = trendingMoviesQuery.data?.movies?.[0]
  const spotlightDetailsQuery = useMovieDetails(
    !isSearchMode ? spotlightMovie?.tmdbId : undefined,
  )

  useEffect(() => {
    const trimmedDraft = searchDraft.trim()
    if (trimmedDraft === trimmedActiveQuery) return

    const timer = window.setTimeout(() => {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          if (trimmedDraft) {
            next.set('q', trimmedDraft)
          } else {
            next.delete('q')
          }
          next.delete('page')
          return next
        },
        { replace: true, preventScrollReset: true },
      )
    }, 350)

    return () => window.clearTimeout(timer)
  }, [searchDraft, trimmedActiveQuery, setSearchParams])

  const searchResults = useMemo(() => {
    const raw = searchQuery.data?.people ?? []
    const seen = new Set<number>()
    return raw.filter((person) => {
      if (seen.has(person.id)) return false
      seen.add(person.id)
      return true
    })
  }, [searchQuery.data])

  const spotlightArtists = useMemo<SpotlightArtist[]>(() => {
    const credits = spotlightDetailsQuery.data?.credits
    if (!credits) return []

    const byId = new Map<number, SpotlightArtist>()
    const addArtist = (
      person: { id: number; name: string; profileUrl: string | null },
      roleLabel: string,
    ) => {
      if (!person.id || byId.has(person.id)) return
      byId.set(person.id, {
        id: person.id,
        name: person.name,
        profileUrl: person.profileUrl,
        roleLabel,
      })
    }

    for (const d of credits.directors) addArtist(d, 'Director')
    for (const w of credits.writers) addArtist(w, 'Screenplay')
    for (const c of credits.cast) {
      addArtist(c, c.character ? `as ${c.character}` : 'Cast')
    }

    return Array.from(byId.values())
  }, [spotlightDetailsQuery.data])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const trimmed = searchDraft.trim()
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (trimmed) {
          next.set('q', trimmed)
        } else {
          next.delete('q')
        }
        next.delete('page')
        return next
      },
      { preventScrollReset: true },
    )
  }

  const handleClearSearch = () => {
    setSearchDraft('')
    setSearchParams({}, { preventScrollReset: true })
  }

  const handlePageChange = (nextPage: number) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        if (nextPage <= 1) {
          next.delete('page')
        } else {
          next.set('page', String(nextPage))
        }
        return next
      },
      { preventScrollReset: true },
    )

    if (typeof window !== 'undefined') {
      const prefersReducedMotion =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      window.scrollTo({
        top: 0,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      })
    }
  }

  const currentUrl = `${location.pathname}${location.search}`

  return (
    <div className="nocturne-atmosphere min-h-[75vh]">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12 lg:px-12">
        <header className="mb-8 max-w-2xl">
          <p className="text-[11px] font-medium tracking-[0.16em] text-verdant-soft uppercase">
            People Discovery
          </p>
          <h1 className="mt-2.5 font-display text-4xl leading-[1.06] text-moonstone sm:text-5xl">
            Behind every story, a storyteller.
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-moonstone-secondary sm:text-base">
            Discover the artists, performers, and filmmakers who bring cinema to life.
          </p>
        </header>

        <div className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <form
              role="search"
              aria-label="Search cinema people"
              onSubmit={handleSubmit}
              className="relative flex-1 sm:max-w-md"
            >
              <label htmlFor="people-search-input" className="sr-only">
                Search actors, directors, and filmmakers by name
              </label>
              <HiOutlineMagnifyingGlass
                className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-moonstone-subtle"
                aria-hidden="true"
              />
              <input
                id="people-search-input"
                type="search"
                value={searchDraft}
                onChange={(event) => setSearchDraft(event.target.value)}
                placeholder="Search actors, directors, writers..."
                className="min-h-[44px] w-full rounded-[4px] border border-hairline-strong bg-nocturne-surface/90 py-2.5 pr-10 pl-10 text-sm text-moonstone placeholder:text-moonstone-subtle transition-colors duration-200 focus:border-verdant-soft focus:outline-none [&::-webkit-search-cancel-button]:hidden"
              />
              {searchDraft ? (
                <button
                  type="button"
                  onClick={handleClearSearch}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] text-moonstone-muted transition-colors hover:bg-nocturne-elevated hover:text-moonstone"
                >
                  <HiOutlineXMark className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </form>

            {isSearchMode ? (
              <button
                type="button"
                onClick={handleClearSearch}
                className="self-start text-xs font-medium text-moonstone-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-verdant-soft sm:self-auto cursor-pointer"
              >
                Clear search
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline pb-3 text-xs text-moonstone-muted">
            <div className="flex flex-wrap items-center gap-2">
              {isSearchMode ? (
                <>
                  <span className="inline-flex items-center gap-2 rounded-[4px] border border-hairline-verdant bg-verdant-deep/45 px-2.5 py-1 text-moonstone-secondary">
                    <span>
                      Search:{' '}
                      <strong className="font-medium text-moonstone">
                        {trimmedActiveQuery}
                      </strong>
                    </span>
                    <button
                      type="button"
                      onClick={handleClearSearch}
                      aria-label="Clear active person search"
                      className="cursor-pointer text-moonstone-muted hover:text-moonstone"
                    >
                      <HiOutlineXMark className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </span>
                  {typeof searchQuery.data?.totalResults === 'number' ? (
                    <span className="text-moonstone-subtle tabular-nums">
                      &middot; {searchQuery.data.totalResults.toLocaleString()} results
                    </span>
                  ) : null}
                </>
              ) : (
                <span>
                  Search by name above, or explore credits from today&apos;s featured film.
                </span>
              )}
            </div>

            <span
              aria-live="polite"
              className={cn(
                'text-[11px] tracking-[0.06em] uppercase transition-opacity duration-200',
                isSearchMode && searchQuery.isFetching
                  ? 'text-verdant-soft opacity-100'
                  : 'opacity-0',
              )}
            >
              Updating...
            </span>
          </div>
        </div>

        <div className="mt-8">
          {isSearchMode ? (
            searchQuery.isLoading ? (
              <div
                aria-label="Searching people"
                className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5"
              >
                {Array.from({ length: 10 }, (_, idx) => (
                  <PersonPortraitSkeleton key={idx} />
                ))}
              </div>
            ) : searchQuery.isError ? (
              <StateFeedback
                tone="error"
                eyebrow="Search Unavailable"
                title="Unable to search people right now"
                description="Kagora could not reach the people search service. Please try again."
                onRetry={() => {
                  void searchQuery.refetch()
                }}
              />
            ) : searchResults.length === 0 ? (
              <StateFeedback
                eyebrow="No Matches"
                title={`No people matched "${trimmedActiveQuery}"`}
                description="Check the spelling or try searching by another actor, director, or writer name."
                action={
                  <Button variant="secondary" size="sm" onClick={handleClearSearch}>
                    Clear search
                  </Button>
                }
              />
            ) : (
              <>
                <div
                  className={cn(
                    'grid grid-cols-2 gap-x-4 gap-y-8 transition-opacity duration-200 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5',
                    searchQuery.isPlaceholderData && 'opacity-70',
                  )}
                >
                  {searchResults.map((person) => (
                    <PersonPortraitCard
                      key={person.id}
                      id={person.id}
                      name={person.name}
                      profileUrl={person.profileUrl}
                      department={person.knownForDepartment}
                      fromPeopleUrl={currentUrl}
                    />
                  ))}
                </div>

                <CataloguePagination
                  page={searchQuery.data?.page ?? page}
                  totalPages={searchQuery.data?.totalPages ?? 1}
                  isFetching={searchQuery.isFetching}
                  onPageChange={handlePageChange}
                />
              </>
            )
          ) : trendingMoviesQuery.isLoading || spotlightDetailsQuery.isLoading ? (
            <div
              aria-label="Loading featured film artists"
              className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5"
            >
              {Array.from({ length: 10 }, (_, idx) => (
                <PersonPortraitSkeleton key={idx} />
              ))}
            </div>
          ) : spotlightArtists.length > 0 && spotlightMovie ? (
            <section aria-labelledby="spotlight-artists-heading">
              <SectionRule index="I." label="In Today's Spotlight" />

              <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2
                    id="spotlight-artists-heading"
                    className="font-display text-2xl text-moonstone sm:text-3xl"
                  >
                    Artists behind {spotlightMovie.title}
                  </h2>
                  <p className="mt-1 text-sm text-moonstone-muted">
                    Select any filmmaker or performer to view their biography and full filmography.
                  </p>
                </div>

                <Link
                  to={`/movies/${spotlightMovie.tmdbId}`}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-verdant-soft underline decoration-hairline-verdant underline-offset-4 transition-colors hover:text-moonstone"
                >
                  <span>Open {spotlightMovie.title}</span>
                  <HiOutlineArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-7 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5">
                {spotlightArtists.map((artist) => (
                  <PersonPortraitCard
                    key={artist.id}
                    id={artist.id}
                    name={artist.name}
                    profileUrl={artist.profileUrl}
                    subtitle={artist.roleLabel}
                    fromPeopleUrl={currentUrl}
                  />
                ))}
              </div>
            </section>
          ) : (
            <StateFeedback
              eyebrow="Search Archive"
              title="Search for any cinema artist"
              description="Enter an actor, director, or screenwriter's name above to explore their biography and filmography."
            />
          )}
        </div>
      </div>
    </div>
  )
}
