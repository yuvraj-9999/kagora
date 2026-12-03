import { Fragment } from 'react'
import { Link } from 'react-router'
import { SectionRule } from '@/components/ui/SectionRule'
import type {
  MovieCastMember,
  MovieCrewMember,
} from '@/features/movies/types/movie.types'
import { PersonPortraitImage } from '@/features/people/components/PersonPortraitImage'

interface MovieCreditsSectionProps {
  movieId?: number
  movieTitle?: string
  directors: MovieCrewMember[]
  writers: MovieCrewMember[]
  cast: MovieCastMember[]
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
  movieId,
  movieTitle,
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

  const fromMovieState =
    typeof movieId === 'number' && movieId > 0
      ? {
          fromMovie: {
            to: `/movies/${movieId}`,
            ...(movieTitle ? { title: movieTitle } : {}),
          },
        }
      : undefined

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
                {uniqueDirectors.map((person, idx) => (
                  <Fragment key={person.id || person.name}>
                    {idx > 0 ? ', ' : null}
                    {typeof person.id === 'number' && person.id > 0 ? (
                      <Link
                        to={`/people/${person.id}`}
                        state={fromMovieState}
                        className="underline decoration-hairline-strong underline-offset-4 transition-colors hover:text-verdant-soft"
                      >
                        {person.name}
                      </Link>
                    ) : (
                      person.name
                    )}
                  </Fragment>
                ))}
              </p>
            </div>
          ) : null}

          {uniqueWriters.length > 0 ? (
            <div className="rounded-[4px] border border-hairline bg-nocturne-surface/65 px-5 py-4">
              <p className="text-[11px] font-medium tracking-[0.12em] text-verdant-soft uppercase">
                {uniqueWriters.length > 1 ? 'Screenplay & Writing' : 'Writer'}
              </p>
              <p className="mt-1.5 text-base font-medium text-moonstone">
                {uniqueWriters.map((person, idx) => (
                  <Fragment key={person.id || person.name}>
                    {idx > 0 ? ', ' : null}
                    {typeof person.id === 'number' && person.id > 0 ? (
                      <Link
                        to={`/people/${person.id}`}
                        state={fromMovieState}
                        className="underline decoration-hairline-strong underline-offset-4 transition-colors hover:text-verdant-soft"
                      >
                        {person.name}
                      </Link>
                    ) : (
                      person.name
                    )}
                  </Fragment>
                ))}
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
            {cast.map((actor) => {
              const cardContent = (
                <>
                  <div className="aspect-[3/4] overflow-hidden rounded-[4px] border border-hairline bg-nocturne-surface transition-[border-color] duration-300 group-hover:border-hairline-verdant group-focus-visible:ring-2 group-focus-visible:ring-verdant-soft">
                    <PersonPortraitImage
                      url={actor.profileUrl}
                      name={actor.name}
                      size="card"
                      sizes="160px"
                      loading="lazy"
                      imageClassName="group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                    />
                  </div>
                  <p className="mt-2.5 line-clamp-1 text-sm font-medium text-moonstone transition-colors duration-200 group-hover:text-verdant-soft">
                    {actor.name}
                  </p>
                  {actor.character ? (
                    <p className="mt-0.5 line-clamp-1 text-xs text-moonstone-muted">
                      {actor.character}
                    </p>
                  ) : null}
                </>
              )

              if (typeof actor.id === 'number' && actor.id > 0) {
                return (
                  <Link
                    key={`${actor.id}-${actor.character ?? actor.name}`}
                    to={`/people/${actor.id}`}
                    state={fromMovieState}
                    className="group w-36 shrink-0 snap-start focus-visible:outline-none sm:w-40"
                  >
                    {cardContent}
                  </Link>
                )
              }

              return (
                <article
                  key={`${actor.id}-${actor.character ?? actor.name}`}
                  className="w-36 shrink-0 snap-start sm:w-40"
                >
                  {cardContent}
                </article>
              )
            })}
          </div>
        </div>
      ) : null}
    </section>
  )
}
