import { useMemo } from 'react'
import { SectionRule } from '@/components/ui/SectionRule'
import { MoviePosterCard } from '@/features/movies/components/MoviePosterCard'
import { useMovieRecommendations } from '@/features/movies/hooks/useMovies'

interface MovieRecommendationsSectionProps {
  movieId: number
}

export function MovieRecommendationsSection({
  movieId,
}: MovieRecommendationsSectionProps) {
  const recommendationsQuery = useMovieRecommendations(movieId, 1)

  const recommendations = useMemo(() => {
    const raw = recommendationsQuery.data?.movies ?? []
    const seen = new Set<number>([movieId])
    return raw
      .filter((item) => {
        if (seen.has(item.tmdbId)) return false
        seen.add(item.tmdbId)
        return true
      })
      .slice(0, 10)
  }, [recommendationsQuery.data, movieId])

  if (recommendationsQuery.isLoading || recommendationsQuery.isError || recommendations.length === 0) {
    return null
  }

  return (
    <section
      aria-labelledby="continue-journey-heading"
      className="mx-auto max-w-7xl border-t border-hairline px-5 py-14 sm:px-8 lg:px-12"
    >
      <SectionRule index="IV." label="Related Films" />

      <div className="mt-8">
        <h2
          id="continue-journey-heading"
          className="font-display text-3xl text-moonstone sm:text-4xl"
        >
          Continue the journey.
        </h2>
        <p className="mt-2 text-sm text-moonstone-muted">
          Films resonating in mood, theme, or cinematic craft.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 sm:gap-x-5 lg:grid-cols-5">
        {recommendations.map((movie) => (
          <MoviePosterCard key={movie.tmdbId} movie={movie} />
        ))}
      </div>
    </section>
  )
}
