import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { Button } from '@/components/ui/Button'
import { StateFeedback } from '@/components/ui/StateFeedback'
import {
  AuthPromptModal,
  type AuthPromptAction,
} from '@/features/auth/components/AuthPromptModal'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  extractValidPendingAction,
  type PendingMovieAction,
} from '@/features/auth/utils/redirect'
import { useMovieCollectionsActions } from '@/features/collections/hooks/useCollectionsActions'
import { CatalogueMovieCard } from '@/features/movies/components/CatalogueMovieCard'
import { CataloguePagination } from '@/features/movies/components/CataloguePagination'
import { CatalogueToolbar } from '@/features/movies/components/CatalogueToolbar'
import { FilmPreviewModal } from '@/features/movies/components/FilmPreviewModal'
import { MoviePosterSkeleton } from '@/features/movies/components/MoviePosterCard'
import { useCatalogueMovies, useMovieDetails } from '@/features/movies/hooks/useMovies'
import { useBatchMovieVerdicts } from '@/features/reviews/hooks/useMovieReviews'
import type { CatalogueFeed, MovieSummary } from '@/features/movies/types/movie.types'
import { notify } from '@/lib/notifications'

const executedPendingKeys = new Set<string>()

function parseFeedParam(rawFeed: string | null): CatalogueFeed {
  return rawFeed === 'trending' ? 'trending' : 'popular'
}

function parsePageParam(rawPage: string | null): number {
  if (!rawPage) return 1
  const parsed = Number.parseInt(rawPage, 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1
}

function parseFilmParam(rawFilm: string | null): number | undefined {
  if (!rawFilm) return undefined
  const parsed = Number.parseInt(rawFilm, 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined
}

interface PromptState {
  action: AuthPromptAction
  movie: MovieSummary
}

export function MoviesPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  const navigate = useNavigate()

  const authStatus = useAuthStore((state) => state.status)
  const isAuthenticated = authStatus === 'authenticated'

  const urlQuery = searchParams.get('q') ?? ''
  const feed = parseFeedParam(searchParams.get('feed'))
  const page = parsePageParam(searchParams.get('page'))
  const filmParamId = parseFilmParam(searchParams.get('film'))

  const [searchDraft, setSearchDraft] = useState(urlQuery)
  const [prevUrlQuery, setPrevUrlQuery] = useState(urlQuery)
  if (urlQuery !== prevUrlQuery) {
    setPrevUrlQuery(urlQuery)
    setSearchDraft(urlQuery)
  }

  const [promptState, setPromptState] = useState<PromptState | null>(null)

  const catalogueQuery = useCatalogueMovies({
    feed,
    query: urlQuery,
    page,
  })

  const {
    favoritedIds,
    watchlistedIds,
    pendingFavoriteIds,
    pendingWatchlistIds,
    favoritesLoaded,
    watchlistLoaded,
    isCollectionsError,
    refetchCollections,
    toggleFavorite,
    toggleWatchlist,
  } = useMovieCollectionsActions()

  // Debounce search input -> URL search params (resetting pagination to page 1).
  useEffect(() => {
    const trimmedDraft = searchDraft.trim()
    const trimmedUrl = urlQuery.trim()
    if (trimmedDraft === trimmedUrl) return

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
  }, [searchDraft, urlQuery, setSearchParams])

  // Deduplicate movies cleanly in case TMDb returns overlapping items within a page.
  const movies = useMemo(() => {
    const raw = catalogueQuery.data?.movies ?? []
    const seen = new Set<number>()
    return raw.filter((item) => {
      if (seen.has(item.tmdbId)) return false
      seen.add(item.tmdbId)
      return true
    })
  }, [catalogueQuery.data])

  const movieIds = useMemo(
    () => movies.map((item) => item.tmdbId),
    [movies],
  )
  const { data: batchVerdicts } = useBatchMovieVerdicts(movieIds)

  const matchedCatalogueFilm = useMemo(
    () =>
      filmParamId ? movies.find((item) => item.tmdbId === filmParamId) ?? null : null,
    [filmParamId, movies],
  )

  // Only fetch single-film summary when arriving with ?film=<id> not present in the active page.
  const deepLinkedFilmQuery = useMovieDetails(
    filmParamId && !matchedCatalogueFilm ? filmParamId : undefined,
  )
  const activePreviewMovie = matchedCatalogueFilm ?? deepLinkedFilmQuery.data ?? null

  // Execute one-time validated pending action after returning from /login.
  const pendingAction = extractValidPendingAction(location.state)
  useEffect(() => {
    if (!isAuthenticated || !pendingAction) return

    const ready =
      pendingAction.type === 'favorite' ? favoritesLoaded : watchlistLoaded
    if (!ready) return

    const executionKey = `${location.key}:${pendingAction.type}:${pendingAction.tmdbId}`
    if (executedPendingKeys.has(executionKey)) return
    executedPendingKeys.add(executionKey)

    const currentUrl = `${location.pathname}${location.search}`
    navigate(currentUrl, { replace: true, preventScrollReset: true, state: null })

    if (pendingAction.type === 'favorite') {
      if (favoritedIds.has(pendingAction.tmdbId)) {
        notify.success('This film is already in your favourites.')
        return
      }
      void toggleFavorite(pendingAction.tmdbId)
      return
    }

    if (watchlistedIds.has(pendingAction.tmdbId)) {
      notify.success('This film is already in your watchlist.')
      return
    }
    void toggleWatchlist(pendingAction.tmdbId)
  }, [
    isAuthenticated,
    pendingAction,
    favoritesLoaded,
    watchlistLoaded,
    favoritedIds,
    watchlistedIds,
    location.key,
    location.pathname,
    location.search,
    navigate,
    toggleFavorite,
    toggleWatchlist,
  ])

  const handleSearchSubmit = (value: string) => {
    const trimmed = value.trim()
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
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('q')
        next.delete('page')
        return next
      },
      { preventScrollReset: true },
    )
  }

  const handleFeedChange = (nextFeed: CatalogueFeed) => {
    setSearchDraft('')
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('q')
        next.delete('page')
        if (nextFeed === 'popular') {
          next.delete('feed')
        } else {
          next.set('feed', nextFeed)
        }
        return next
      },
      { preventScrollReset: true },
    )
  }

  const handleResetAll = () => {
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

  const handleOpenFilm = (movie: MovieSummary) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('film', String(movie.tmdbId))
        return next
      },
      { replace: false, preventScrollReset: true },
    )
  }

  const handleCloseFilm = () => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('film')
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }

  const handleFavoriteClick = (movie: MovieSummary) => {
    if (!isAuthenticated) {
      setPromptState({ action: 'favorite', movie })
      return
    }
    void toggleFavorite(movie.tmdbId)
  }

  const handleWatchlistClick = (movie: MovieSummary) => {
    if (!isAuthenticated) {
      setPromptState({ action: 'watchlist', movie })
      return
    }
    void toggleWatchlist(movie.tmdbId)
  }

  const isSearchMode = urlQuery.trim().length > 0
  const totalPages = catalogueQuery.data?.totalPages ?? 1
  const currentUrlWithQuery = `${location.pathname}${location.search}`

  const promptPendingAction: PendingMovieAction | null = promptState
    ? {
        type: promptState.action === 'watchlist' ? 'watchlist' : 'favorite',
        tmdbId: promptState.movie.tmdbId,
        title: promptState.movie.title,
      }
    : null

  return (
    <div className="nocturne-atmosphere min-h-[75vh]">
      <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 sm:py-12 lg:px-12">
        <header className="mb-8 max-w-2xl">
          <p className="text-[11px] font-medium tracking-[0.16em] text-verdant-soft uppercase">
            Movies Catalogue
          </p>
          <h1 className="mt-2.5 font-display text-4xl leading-[1.06] text-moonstone sm:text-5xl">
            Explore the cinema.
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-moonstone-secondary sm:text-base">
            Search the film archive, browse popular and trending releases, and save titles to
            your personal collection.
          </p>
        </header>

        <CatalogueToolbar
          searchInput={searchDraft}
          activeQuery={urlQuery}
          feed={feed}
          totalResults={catalogueQuery.data?.totalResults}
          isFetching={catalogueQuery.isFetching}
          onSearchInputChange={setSearchDraft}
          onSearchSubmit={handleSearchSubmit}
          onClearSearch={handleClearSearch}
          onFeedChange={handleFeedChange}
          onResetAll={handleResetAll}
        />

        {isAuthenticated && isCollectionsError ? (
          <div className="mt-6">
            <StateFeedback
              tone="error"
              eyebrow="Archive Sync"
              title="Could not load your saved collections"
              description="Your browsing session is active, though favourite and watchlist badges could not be synced."
              retryLabel="Retry sync"
              onRetry={refetchCollections}
            />
          </div>
        ) : null}

        <div className="mt-8">
          {catalogueQuery.isLoading ? (
            <div
              aria-label="Loading movies"
              className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5"
            >
              {Array.from({ length: 15 }, (_, idx) => (
                <MoviePosterSkeleton key={idx} />
              ))}
            </div>
          ) : catalogueQuery.isError ? (
            <StateFeedback
              tone="error"
              eyebrow="Catalogue Unavailable"
              title="Unable to load films right now"
              description="Kagora could not reach the film catalogue service. Try again in a moment."
              onRetry={() => {
                void catalogueQuery.refetch()
              }}
            />
          ) : movies.length === 0 ? (
            <StateFeedback
              eyebrow={isSearchMode ? 'No Matches' : 'Empty Archive'}
              title={
                isSearchMode
                  ? `No films matched "${urlQuery.trim()}"`
                  : 'No films found on this page'
              }
              description={
                isSearchMode
                  ? 'Try another title or clear your search to return to the curated feeds.'
                  : 'Return to the first page or reset your browsing view.'
              }
              action={
                isSearchMode ? (
                  <Button variant="secondary" size="sm" onClick={handleClearSearch}>
                    Clear search
                  </Button>
                ) : (
                  <Button variant="secondary" size="sm" onClick={handleResetAll}>
                    Reset view
                  </Button>
                )
              }
            />
          ) : (
            <>
              <div
                className={
                  catalogueQuery.isPlaceholderData
                    ? 'grid grid-cols-2 gap-x-4 gap-y-8 opacity-70 transition-opacity duration-200 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5'
                    : 'grid grid-cols-2 gap-x-4 gap-y-8 transition-opacity duration-200 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-4 xl:grid-cols-5'
                }
              >
                {movies.map((movie) => (
                  <CatalogueMovieCard
                    key={movie.tmdbId}
                    movie={movie}
                    kagoraMeter={batchVerdicts?.[String(movie.tmdbId)]}
                    isFavorited={favoritedIds.has(movie.tmdbId)}
                    isWatchlisted={watchlistedIds.has(movie.tmdbId)}
                    isFavoritePending={pendingFavoriteIds.has(movie.tmdbId)}
                    isWatchlistPending={pendingWatchlistIds.has(movie.tmdbId)}
                    onOpenFilm={handleOpenFilm}
                    onToggleFavorite={handleFavoriteClick}
                    onToggleWatchlist={handleWatchlistClick}
                  />
                ))}
              </div>

              <CataloguePagination
                page={catalogueQuery.data?.page ?? page}
                totalPages={totalPages}
                isFetching={catalogueQuery.isFetching}
                onPageChange={handlePageChange}
              />
            </>
          )}
        </div>
      </div>

      <FilmPreviewModal
        movie={activePreviewMovie}
        fromCatalogueUrl={currentUrlWithQuery}
        isFavorited={
          activePreviewMovie ? favoritedIds.has(activePreviewMovie.tmdbId) : false
        }
        isWatchlisted={
          activePreviewMovie ? watchlistedIds.has(activePreviewMovie.tmdbId) : false
        }
        isFavoritePending={
          activePreviewMovie ? pendingFavoriteIds.has(activePreviewMovie.tmdbId) : false
        }
        isWatchlistPending={
          activePreviewMovie ? pendingWatchlistIds.has(activePreviewMovie.tmdbId) : false
        }
        onClose={handleCloseFilm}
        onToggleFavorite={handleFavoriteClick}
        onToggleWatchlist={handleWatchlistClick}
      />

      <AuthPromptModal
        isOpen={Boolean(promptState)}
        action={promptState?.action ?? null}
        subjectTitle={promptState?.movie.title}
        returnTo={currentUrlWithQuery}
        pendingAction={promptPendingAction}
        onClose={() => setPromptState(null)}
      />
    </div>
  )
}
