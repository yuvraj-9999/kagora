import { useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { useLocation, useNavigate, useParams } from 'react-router'
import { LinkButton } from '@/components/ui/Button'
import { StateFeedback } from '@/components/ui/StateFeedback'
import {
  AuthPromptModal,
  type AuthPromptAction,
} from '@/features/auth/components/AuthPromptModal'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  extractValidPendingAction,
  resolveSafeRedirectTarget,
  type PendingMovieAction,
} from '@/features/auth/utils/redirect'
import { useMovieCollectionsActions } from '@/features/collections/hooks/useCollectionsActions'
import { MovieCreditsSection } from '@/features/movies/components/details/MovieCreditsSection'
import { MovieDetailsHero } from '@/features/movies/components/details/MovieDetailsHero'
import { MovieOverviewSection } from '@/features/movies/components/details/MovieOverviewSection'
import { MovieRecommendationsSection } from '@/features/movies/components/details/MovieRecommendationsSection'
import { useMovieDetails } from '@/features/movies/hooks/useMovies'
import { EMPTY_KAGORA_METER } from '@/features/reviews/constants/verdicts'
import { MovieReviewsSection } from '@/features/reviews/components/MovieReviewsSection'
import { shouldOpenPendingReviewComposer } from '@/features/reviews/utils/reviewEligibility'
import { useMovieReviews } from '@/features/reviews/hooks/useMovieReviews'
import { notify } from '@/lib/notifications'

const executedDetailPendingKeys = new Set<string>()

function parseMovieIdParam(rawId: string | undefined): number | undefined {
  if (!rawId || !/^\d+$/.test(rawId)) return undefined
  const parsed = Number.parseInt(rawId, 10)
  return Number.isInteger(parsed) && parsed > 0 ? parsed : undefined
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function resolveBackDestination(state: unknown): {
  backTo: string
  backLabel: string
} {
  if (isRecord(state) && isRecord(state.fromPerson)) {
    const rawTo = state.fromPerson.to
    const rawName = state.fromPerson.name
    if (typeof rawTo === 'string') {
      const safe = resolveSafeRedirectTarget({ from: rawTo })
      if (safe.startsWith('/people/')) {
        const label =
          typeof rawName === 'string' && rawName.trim()
            ? `Back to ${rawName.trim()}`
            : 'Back to artist'
        return { backTo: safe, backLabel: label }
      }
    }
  }

  if (isRecord(state) && typeof state.fromCatalogue === 'string') {
    const safe = resolveSafeRedirectTarget({ from: state.fromCatalogue })
    if (safe.startsWith('/movies')) {
      return { backTo: safe, backLabel: 'Back to catalogue' }
    }
  }

  if (isRecord(state) && typeof state.fromCollections === 'string') {
    const safe = resolveSafeRedirectTarget({ from: state.fromCollections })
    if (safe.startsWith('/collections')) {
      return { backTo: safe, backLabel: 'Back to Collections' }
    }
  }

  return { backTo: '/movies', backLabel: 'Movies Catalogue' }
}

function MovieDetailsSkeleton() {
  return (
    <div aria-label="Loading film details" className="nocturne-atmosphere">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-12 lg:py-16">
        <div className="h-4 w-32 animate-pulse bg-nocturne-elevated" />
        <div className="mt-8 grid gap-8 md:grid-cols-12 md:items-end lg:gap-12">
          <div className="md:col-span-4 lg:col-span-3">
            <div className="mx-auto aspect-[2/3] w-48 animate-pulse rounded-[4px] border border-hairline bg-nocturne-surface sm:w-56 md:mx-0 md:w-full" />
          </div>
          <div className="space-y-4 md:col-span-8 lg:col-span-9">
            <div className="h-5 w-28 animate-pulse bg-nocturne-elevated" />
            <div className="h-12 w-3/4 animate-pulse bg-nocturne-elevated" />
            <div className="h-6 w-1/2 animate-pulse bg-nocturne-surface" />
            <div className="flex gap-3 pt-4">
              <div className="h-11 w-40 animate-pulse bg-nocturne-elevated" />
              <div className="h-11 w-40 animate-pulse bg-nocturne-surface" />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

export function MovieDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const movieId = parseMovieIdParam(id)

  if (!movieId) {
    return (
      <section className="nocturne-atmosphere mx-auto max-w-4xl px-5 py-20 sm:px-8">
        <StateFeedback
          tone="error"
          eyebrow="Invalid Film"
          title="Film record could not be identified"
          description="The requested movie identifier is invalid."
          action={
            <LinkButton to="/movies" variant="secondary" size="sm">
              Browse Movies Catalogue
            </LinkButton>
          }
        />
      </section>
    )
  }

  return <MovieDetailsContent key={movieId} movieId={movieId} />
}

function MovieDetailsContent({ movieId }: { movieId: number }) {
  const location = useLocation()
  const navigate = useNavigate()

  const authStatus = useAuthStore((state) => state.status)
  const currentUser = useAuthStore((state) => state.user)
  const isAuthenticated = authStatus === 'authenticated' && Boolean(currentUser)

  const movieQuery = useMovieDetails(movieId)
  const reviewsQuery = useMovieReviews(movieId)

  const {
    favoritedIds,
    watchlistedIds,
    pendingFavoriteIds,
    pendingWatchlistIds,
    favoritesLoaded,
    watchlistLoaded,
    toggleFavorite,
    toggleWatchlist,
  } = useMovieCollectionsActions()

  const [promptAction, setPromptAction] = useState<AuthPromptAction | null>(null)
  const [composerOpen, setComposerOpen] = useState(false)
  const [autoFocusComposer, setAutoFocusComposer] = useState(false)

  const reviewsSectionRef = useRef<HTMLElement | null>(null)

  const scrollToReviews = () => {
    if (typeof window === 'undefined' || !reviewsSectionRef.current) return
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    reviewsSectionRef.current.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    })
  }

  // Handle safe one-time pending action restoration when returning from /login.
  const pendingAction = extractValidPendingAction(location.state)
  useEffect(() => {
    if (!isAuthenticated || !movieId || !pendingAction || pendingAction.tmdbId !== movieId) {
      return
    }

    if (pendingAction.type === 'review') {
      if (!reviewsQuery.isSuccess) return
      const key = `${location.key}:review:${movieId}`
      if (executedDetailPendingKeys.has(key)) return
      executedDetailPendingKeys.add(key)

      navigate(`${location.pathname}${location.search}`, {
        replace: true,
        preventScrollReset: true,
        state: null,
      })
      const timer = window.setTimeout(() => {
        if (
          shouldOpenPendingReviewComposer(
            pendingAction.type,
            reviewsQuery.data?.eligibility,
          )
        ) {
          setComposerOpen(true)
          setAutoFocusComposer(true)
        }
        scrollToReviews()
      }, 0)
      return () => window.clearTimeout(timer)
    }

    const ready = pendingAction.type === 'favorite' ? favoritesLoaded : watchlistLoaded
    if (!ready) return

    const key = `${location.key}:${pendingAction.type}:${movieId}`
    if (executedDetailPendingKeys.has(key)) return
    executedDetailPendingKeys.add(key)

    navigate(`${location.pathname}${location.search}`, {
      replace: true,
      preventScrollReset: true,
      state: null,
    })

    if (pendingAction.type === 'favorite') {
      if (favoritedIds.has(movieId)) {
        notify.success('This film is already in your favourites.')
        return
      }
      void toggleFavorite(movieId)
      return
    }

    if (watchlistedIds.has(movieId)) {
      notify.success('This film is already in your watchlist.')
      return
    }
    void toggleWatchlist(movieId)
  }, [
    isAuthenticated,
    movieId,
    pendingAction,
    favoritesLoaded,
    watchlistLoaded,
    reviewsQuery.isSuccess,
    reviewsQuery.data?.eligibility,
    favoritedIds,
    watchlistedIds,
    location.key,
    location.pathname,
    location.search,
    navigate,
    toggleFavorite,
    toggleWatchlist,
  ])

  if (movieQuery.isLoading) {
    return <MovieDetailsSkeleton />
  }

  if (movieQuery.isError || !movieQuery.data) {
    const isNotFound =
      axios.isAxiosError(movieQuery.error) && movieQuery.error.response?.status === 404

    return (
      <section className="nocturne-atmosphere mx-auto max-w-4xl px-5 py-20 sm:px-8">
        <StateFeedback
          tone="error"
          eyebrow={isNotFound ? 'Not Found' : 'Archive Unavailable'}
          title={isNotFound ? 'Film not found in the archive' : 'Unable to load film details'}
          description={
            isNotFound
              ? 'We could not locate a record for this movie identifier.'
              : 'Kagora could not retrieve this film right now. Try again in a moment.'
          }
          onRetry={
            isNotFound
              ? undefined
              : () => {
                  void movieQuery.refetch()
                }
          }
          action={
            <LinkButton to="/movies" variant="secondary" size="sm">
              Return to Catalogue
            </LinkButton>
          }
        />
      </section>
    )
  }

  const movie = movieQuery.data
  const reviews = reviewsQuery.data?.reviews ?? []
  const kagoraMeter = reviewsQuery.data?.kagoraMeter ?? EMPTY_KAGORA_METER
  const eligibility = reviewsQuery.data?.eligibility
  const isReviewEligible = Boolean(reviewsQuery.isSuccess && eligibility?.eligible)
  const hasUserReview = isAuthenticated
    ? reviews.some((item) => {
        const authorId = typeof item.userId === 'string' ? item.userId : item.userId?._id
        return Boolean(authorId && authorId === currentUser?.id)
      })
    : false

  const { backTo, backLabel } = resolveBackDestination(location.state)

  const handleToggleFavorite = () => {
    if (!isAuthenticated) {
      setPromptAction('favorite')
      return
    }
    void toggleFavorite(movie.tmdbId)
  }

  const handleToggleWatchlist = () => {
    if (!isAuthenticated) {
      setPromptAction('watchlist')
      return
    }
    void toggleWatchlist(movie.tmdbId)
  }

  const handleWriteOrEditReview = () => {
    if (!isReviewEligible) {
      return
    }
    if (!isAuthenticated) {
      setPromptAction('review')
      return
    }
    setComposerOpen(true)
    setAutoFocusComposer(true)
    scrollToReviews()
  }

  const promptPendingAction: PendingMovieAction | null = promptAction
    ? {
        type:
          promptAction === 'watchlist'
            ? 'watchlist'
            : promptAction === 'review'
              ? 'review'
              : 'favorite',
        tmdbId: movie.tmdbId,
        title: movie.title,
      }
    : null

  return (
    <div>
      <MovieDetailsHero
        movie={movie}
        backTo={backTo}
        backLabel={backLabel}
        isFavorited={favoritedIds.has(movie.tmdbId)}
        isWatchlisted={watchlistedIds.has(movie.tmdbId)}
        isFavoritePending={pendingFavoriteIds.has(movie.tmdbId)}
        isWatchlistPending={pendingWatchlistIds.has(movie.tmdbId)}
        hasUserReview={hasUserReview}
        canReview={isReviewEligible}
        onToggleFavorite={handleToggleFavorite}
        onToggleWatchlist={handleToggleWatchlist}
        onWriteOrEditReview={handleWriteOrEditReview}
      />

      <MovieOverviewSection movie={movie} />

      <MovieCreditsSection
        movieId={movie.tmdbId}
        movieTitle={movie.title}
        directors={movie.credits?.directors ?? []}
        writers={movie.credits?.writers ?? []}
        cast={movie.credits?.cast ?? []}
      />

      <MovieReviewsSection
        tmdbId={movie.tmdbId}
        reviews={reviews}
        kagoraMeter={kagoraMeter}
        eligibility={eligibility}
        isLoading={reviewsQuery.isLoading}
        isError={reviewsQuery.isError}
        composerOpen={composerOpen}
        autoFocusComposer={autoFocusComposer}
        sectionRef={reviewsSectionRef}
        onRetry={() => {
          void reviewsQuery.refetch()
        }}
        onOpenComposer={() => {
          setComposerOpen(true)
          setAutoFocusComposer(true)
        }}
        onCloseComposer={() => {
          setComposerOpen(false)
          setAutoFocusComposer(false)
        }}
        onRequireAuthForReview={() => setPromptAction('review')}
      />

      <MovieRecommendationsSection movieId={movie.tmdbId} />

      <AuthPromptModal
        isOpen={Boolean(promptAction)}
        action={promptAction}
        subjectTitle={movie.title}
        returnTo={`/movies/${movie.tmdbId}`}
        pendingAction={promptPendingAction}
        onClose={() => setPromptAction(null)}
      />
    </div>
  )
}
