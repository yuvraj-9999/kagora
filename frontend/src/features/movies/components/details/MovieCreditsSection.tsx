import { useState } from 'react'
import { HiOutlineUser } from 'react-icons/hi2'
import { SectionRule } from '@/components/ui/SectionRule'
import type {
  MovieCastMember,
  MovieCrewMember,
} from '@/features/movies/types/movie.types'

interface MovieCreditsSectionProps {
  directors: MovieCrewMember[]
  writers: MovieCrewMember[]
  cast: MovieCastMember[]
}

const TMDB_ORIGINAL_PREFIX = 'https://image.tmdb.org/t/p/original/'

function resolveProfileSrc(url: string | null): string | null {
  if (!url) return null
  if (url.startsWith(TMDB_ORIGINAL_PREFIX)) {
    return `https://image.tmdb.org/t/p/w342/${url.slice(TMDB_ORIGINAL_PREFIX.length)}`
  }
  return url
}

function CastPortrait({
  profileUrl,
  name,
}: {
  profileUrl: string | null
  name: string
}) {
  const [failed, setFailed] = useState(false)
  const src = resolveProfileSrc(profileUrl)

  if (!src || failed) {
    return (
      <div className="flex h-full w-full flex-col items-center justify-center bg-nocturne-surface text-moonstone-subtle">
        <HiOutlineUser className="h-8 w-8 opacity-60" aria-hidden="true" />
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={name}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="h-full w-full object-cover object-top"
    />
  )
}

function deduplicateCrew(members: MovieCrewMember[]): MovieCrewMember[] {
  const seen = new Set<number>()
  return members.filter((member) => {
    if (seen.has(member.id)) return false
    seen.add(member.id)
    return true
  })
}

export function MovieCreditsSection({
  directors,
  writers,
  cast,
}: MovieCreditsSectionProps) {
  const uniqueDirectors = deduplicateCrew(directors)
  const uniqueWriters = deduplicateCrew(writers)

  const hasCrew = uniqueDirectors.length > 0 || uniqueWriters.length > 0
  const hasCast = cast.length > 0

  if (!hasCrew && !hasCast) {
    return null
  }

  return (
    <section
      aria-labelledby="film-credits-heading"
      className="mx-auto max-w-7xl border-t border-hairline px-5 py-14 sm:px-8 lg:px-12"
    >
      <SectionRule index="II." label="Cast & Crew" />

      <div className="mt-8 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <h2 id="film-credits-heading" className="font-display text-3xl text-moonstone sm:text-4xl">
          Key Voices &amp; Ensemble
        </h2>
      </div>

      {hasCrew ? (
        <div className="mt-7 grid gap-4 sm:grid-cols-2">
          {uniqueDirectors.length > 0 ? (
            <div className="rounded-[4px] border border-hairline bg-nocturne-surface/65 px-5 py-4">
              <p className="text-[11px] font-medium tracking-[0.12em] text-verdant-soft uppercase">
                {uniqueDirectors.length > 1 ? 'Directors' : 'Director'}
              </p>
              <p className="mt-1.5 text-base font-medium text-moonstone">
                {uniqueDirectors.map((person) => person.name).join(', ')}
              </p>
            </div>
          ) : null}

          {uniqueWriters.length > 0 ? (
            <div className="rounded-[4px] border border-hairline bg-nocturne-surface/65 px-5 py-4">
              <p className="text-[11px] font-medium tracking-[0.12em] text-verdant-soft uppercase">
                {uniqueWriters.length > 1 ? 'Screenplay & Writing' : 'Writer'}
              </p>
              <p className="mt-1.5 text-base font-medium text-moonstone">
                {uniqueWriters.map((person) => person.name).join(', ')}
              </p>
            </div>
          ) : null}
        </div>
      ) : null}

      {hasCast ? (
        <div className="mt-9">
          <h3 className="text-xs font-medium tracking-[0.12em] text-moonstone-muted uppercase">
            Principal Cast
          </h3>

          <div className="no-scrollbar mt-4 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2">
            {cast.map((actor) => (
              <article
                key={`${actor.id}-${actor.character ?? actor.name}`}
                className="w-36 shrink-0 snap-start sm:w-40"
              >
                <div className="aspect-[3/4] overflow-hidden rounded-[4px] border border-hairline bg-nocturne-surface">
                  <CastPortrait profileUrl={actor.profileUrl} name={actor.name} />
                </div>
                <p className="mt-2.5 line-clamp-1 text-sm font-medium text-moonstone">
                  {actor.name}
                </p>
                {actor.character ? (
                  <p className="mt-0.5 line-clamp-1 text-xs text-moonstone-muted">
                    {actor.character}
                  </p>
                ) : null}
              </article>
            ))}
          </div>
        </div>
      ) : null}
    </section>
  )
}
