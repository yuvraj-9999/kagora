import { useMemo, useState } from 'react'
import {
  usePopularMovies,
  useTrendingMovies,
} from '@/features/movies/hooks/useMovies'
import { FeaturedHero } from '@/features/movies/components/FeaturedHero'
import { TrendingShowcase } from '@/features/movies/components/TrendingShowcase'
import { PopularShowcase } from '@/features/movies/components/PopularShowcase'
import { EchoesSection } from '@/features/movies/components/EchoesSection'
import { CompanionInvitation } from '@/features/movies/components/CompanionInvitation'

export function HomePage() {
  const [selectedHeroIndex, setSelectedHeroIndex] = useState(0)

  const trendingQuery = useTrendingMovies(1)
  const popularQuery = usePopularMovies(1)

  const trendingMovies = useMemo(
    () => trendingQuery.data?.movies ?? [],
    [trendingQuery.data],
  )
  const popularMovies = useMemo(
    () => popularQuery.data?.movies ?? [],
    [popularQuery.data],
  )

  const featuredCandidates = useMemo(() => {
    const withBackdrops = trendingMovies.filter((movie) => Boolean(movie.backdropUrl))
    const pool = withBackdrops.length > 0 ? withBackdrops : trendingMovies
    return pool.slice(0, 5)
  }, [trendingMovies])

  const safeHeroIndex =
    featuredCandidates.length > 0
      ? Math.min(selectedHeroIndex, featuredCandidates.length - 1)
      : 0

  const activeFeaturedMovie = featuredCandidates[safeHeroIndex]

  // Keep Trending stable as the hero carousel rotates so sections below the fold
  // do not reshuffle or trigger redundant recommendation requests every 7 seconds.
  const trendingShowcaseMovies = useMemo(() => {
    const featuredIds = new Set(featuredCandidates.map((movie) => movie.tmdbId))
    const nonFeatured = trendingMovies.filter(
      (movie) => !featuredIds.has(movie.tmdbId),
    )

    if (nonFeatured.length >= 7) {
      return nonFeatured
    }

    const primaryHeroId = featuredCandidates[0]?.tmdbId
    return primaryHeroId
      ? trendingMovies.filter((movie) => movie.tmdbId !== primaryHeroId)
      : trendingMovies
  }, [trendingMovies, featuredCandidates])

  const leadTrendingMovie = useMemo(
    () =>
      trendingShowcaseMovies.find((movie) => Boolean(movie.backdropUrl)) ??
      trendingShowcaseMovies[0],
    [trendingShowcaseMovies],
  )

  const popularShowcaseMovies = useMemo(() => {
    const usedIds = new Set<number>()
    for (const m of featuredCandidates) {
      usedIds.add(m.tmdbId)
    }
    if (leadTrendingMovie) {
      usedIds.add(leadTrendingMovie.tmdbId)
    }
    for (const m of trendingShowcaseMovies
      .filter((movie) => movie.tmdbId !== leadTrendingMovie?.tmdbId)
      .slice(0, 6)) {
      usedIds.add(m.tmdbId)
    }

    const filtered = popularMovies.filter((movie) => !usedIds.has(movie.tmdbId))
    return filtered.length >= 6 ? filtered : popularMovies
  }, [popularMovies, featuredCandidates, leadTrendingMovie, trendingShowcaseMovies])

  const recommendationSeed = leadTrendingMovie ?? featuredCandidates[0]

  return (
    <div>
      <FeaturedHero
        featuredMovies={featuredCandidates}
        activeMovie={activeFeaturedMovie}
        activeIndex={safeHeroIndex}
        onSelectIndex={setSelectedHeroIndex}
        isLoading={trendingQuery.isLoading}
        isError={trendingQuery.isError}
        onRetry={() => {
          void trendingQuery.refetch()
          void popularQuery.refetch()
        }}
      />

      <TrendingShowcase
        movies={trendingShowcaseMovies}
        leadMovie={leadTrendingMovie}
        isLoading={trendingQuery.isLoading}
        isError={trendingQuery.isError}
      />

      <PopularShowcase
        movies={popularShowcaseMovies}
        isLoading={popularQuery.isLoading}
        isError={popularQuery.isError}
        onRetry={() => {
          void popularQuery.refetch()
        }}
      />

      <EchoesSection seedMovie={recommendationSeed} />

      <CompanionInvitation featuredMovie={activeFeaturedMovie} />
    </div>
  )
}
