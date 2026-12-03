import { HiOutlineArrowTopRightOnSquare } from 'react-icons/hi2'
import { SectionRule } from '@/components/ui/SectionRule'
import type { MovieDetails } from '@/features/movies/types/movie.types'
import { formatRuntime } from '@/lib/format'

interface MovieOverviewSectionProps {
  movie: MovieDetails
}

function formatFullDate(rawDate: string | null): string | null {
  if (!rawDate) return null
  const parsed = new Date(rawDate)
  if (Number.isNaN(parsed.getTime())) return null

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(parsed)
}

function isSafeExternalUrl(rawUrl: string | null): string | null {
  if (!rawUrl) return null
  try {
    const parsed = new URL(rawUrl)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString()
    }
    return null
  } catch {
    return null
  }
}

export function MovieOverviewSection({ movie }: MovieOverviewSectionProps) {
  const formattedRelease = formatFullDate(movie.releaseDate)
  const runtimeLabel = movie.runtime ? formatRuntime(movie.runtime) : null
  const safeHomepage = isSafeExternalUrl(movie.homepage)
  const safeImdbUrl =
    movie.imdbId && /^tt\d+$/i.test(movie.imdbId.trim())
      ? `https://www.imdb.com/title/${movie.imdbId.trim()}/`
      : null

  const facts: { label: string; value: string }[] = []
  if (formattedRelease) {
    facts.push({ label: 'Release Date', value: formattedRelease })
  }
  if (runtimeLabel) {
    facts.push({ label: 'Runtime', value: runtimeLabel })
  }
  if (movie.language) {
    facts.push({ label: 'Original Language', value: movie.language.toUpperCase() })
  }
  if (movie.status) {
    facts.push({ label: 'Status', value: movie.status })
  }

  return (
    <section aria-labelledby="film-overview-heading" className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:px-12">
      <SectionRule index="I." label="Synopsis & Archive" />

      <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:gap-14">
        <div className="lg:col-span-7">
          <h2 id="film-overview-heading" className="font-display text-3xl text-moonstone sm:text-4xl">
            The Story
          </h2>

          {movie.tagline ? (
            <p className="mt-3 font-display text-xl italic text-moonstone-secondary">
              &ldquo;{movie.tagline}&rdquo;
            </p>
          ) : null}

          <p className="mt-5 text-base leading-[1.8] text-moonstone-secondary">
            {movie.overview?.trim() || 'No synopsis is currently available in the archive for this film.'}
          </p>
        </div>

        <aside className="lg:col-span-5">
          <div className="rounded-[4px] border border-hairline bg-nocturne-surface/65 p-6">
            <h3 className="text-[11px] font-medium tracking-[0.14em] text-verdant-soft uppercase">
              Archival Ledger
            </h3>

            {facts.length > 0 ? (
              <dl className="mt-4 divide-y divide-hairline">
                {facts.map((fact) => (
                  <div
                    key={fact.label}
                    className="flex items-baseline justify-between gap-4 py-3 text-sm"
                  >
                    <dt className="text-moonstone-muted">{fact.label}</dt>
                    <dd className="text-right font-medium text-moonstone">{fact.value}</dd>
                  </div>
                ))}
              </dl>
            ) : (
              <p className="mt-4 text-sm text-moonstone-muted">
                Additional production records are unavailable for this title.
              </p>
            )}

            {safeHomepage || safeImdbUrl ? (
              <div className="mt-5 flex flex-wrap items-center gap-4 border-t border-hairline pt-4">
                {safeImdbUrl ? (
                  <a
                    href={safeImdbUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-moonstone-secondary underline decoration-hairline-strong underline-offset-4 transition-colors hover:text-verdant-soft"
                  >
                    <span>IMDb Record</span>
                    <HiOutlineArrowTopRightOnSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : null}

                {safeHomepage ? (
                  <a
                    href={safeHomepage}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-moonstone-secondary underline decoration-hairline-strong underline-offset-4 transition-colors hover:text-verdant-soft"
                  >
                    <span>Official Site</span>
                    <HiOutlineArrowTopRightOnSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            ) : null}
          </div>
        </aside>
      </div>
    </section>
  )
}
