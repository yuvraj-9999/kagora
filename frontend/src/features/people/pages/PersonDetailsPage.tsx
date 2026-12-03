import axios from 'axios'
import { useLocation, useParams } from 'react-router'
import { LinkButton } from '@/components/ui/Button'
import { StateFeedback } from '@/components/ui/StateFeedback'
import { resolveSafeRedirectTarget } from '@/features/auth/utils/redirect'
import { PersonBiographySection } from '@/features/people/components/details/PersonBiographySection'
import { PersonFilmographySection } from '@/features/people/components/details/PersonFilmographySection'
import { PersonHero } from '@/features/people/components/details/PersonHero'
import { usePersonCredits, usePersonDetails } from '@/features/people/hooks/usePeople'

function parsePersonIdParam(rawId: string | undefined): number | undefined {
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
  if (isRecord(state) && isRecord(state.fromMovie)) {
    const rawTo = state.fromMovie.to
    const rawTitle = state.fromMovie.title
    if (typeof rawTo === 'string') {
      const safe = resolveSafeRedirectTarget({ from: rawTo })
      if (safe.startsWith('/movies/')) {
        const label =
          typeof rawTitle === 'string' && rawTitle.trim()
            ? `Back to ${rawTitle.trim()}`
            : 'Back to film'
        return { backTo: safe, backLabel: label }
      }
    }
  }

  if (isRecord(state) && typeof state.fromPeople === 'string') {
    const safe = resolveSafeRedirectTarget({ from: state.fromPeople })
    if (safe.startsWith('/people')) {
      return { backTo: safe, backLabel: 'Back to People' }
    }
  }

  return { backTo: '/people', backLabel: 'People Discovery' }
}

function PersonDetailsSkeleton() {
  return (
    <div aria-label="Loading person profile" className="nocturne-atmosphere">
      <div className="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:px-12 lg:py-16">
        <div className="h-4 w-32 animate-pulse bg-nocturne-elevated" />
        <div className="mt-8 grid gap-8 md:grid-cols-12 md:items-end lg:gap-12">
          <div className="md:col-span-4 lg:col-span-3">
            <div className="mx-auto aspect-[2/3] w-48 animate-pulse rounded-[4px] border border-hairline bg-nocturne-surface sm:w-56 md:mx-0 md:w-full" />
          </div>
          <div className="space-y-4 md:col-span-8 lg:col-span-9">
            <div className="h-5 w-28 animate-pulse bg-nocturne-elevated" />
            <div className="h-12 w-2/3 animate-pulse bg-nocturne-elevated" />
            <div className="h-5 w-1/2 animate-pulse bg-nocturne-surface" />
          </div>
        </div>
      </div>
    </div>
  )
}

function PersonDetailsContent({ personId }: { personId: number }) {
  const location = useLocation()
  const personQuery = usePersonDetails(personId)
  const creditsQuery = usePersonCredits(personId)

  if (personQuery.isLoading) {
    return <PersonDetailsSkeleton />
  }

  if (personQuery.isError || !personQuery.data) {
    const isNotFound =
      axios.isAxiosError(personQuery.error) && personQuery.error.response?.status === 404

    return (
      <section className="nocturne-atmosphere mx-auto max-w-4xl px-5 py-20 sm:px-8">
        <StateFeedback
          tone="error"
          eyebrow={isNotFound ? 'Not Found' : 'Archive Unavailable'}
          title={
            isNotFound ? 'Artist profile not found' : 'Unable to load person profile'
          }
          description={
            isNotFound
              ? 'We could not locate a record for this person identifier.'
              : 'Kagora could not retrieve this artist profile right now. Please try again.'
          }
          onRetry={
            isNotFound
              ? undefined
              : () => {
                  void personQuery.refetch()
                }
          }
          action={
            <LinkButton to="/people" variant="secondary" size="sm">
              Return to People Discovery
            </LinkButton>
          }
        />
      </section>
    )
  }

  const person = personQuery.data
  const { backTo, backLabel } = resolveBackDestination(location.state)

  return (
    <div>
      <PersonHero person={person} backTo={backTo} backLabel={backLabel} />

      <PersonBiographySection name={person.name} biography={person.biography} />

      <PersonFilmographySection
        personId={person.id}
        personName={person.name}
        credits={creditsQuery.data}
        isLoading={creditsQuery.isLoading}
        isError={creditsQuery.isError}
        onRetry={() => {
          void creditsQuery.refetch()
        }}
      />
    </div>
  )
}

export function PersonDetailsPage() {
  const { id } = useParams<{ id: string }>()
  const personId = parsePersonIdParam(id)

  if (!personId) {
    return (
      <section className="nocturne-atmosphere mx-auto max-w-4xl px-5 py-20 sm:px-8">
        <StateFeedback
          tone="error"
          eyebrow="Invalid Profile"
          title="Person identifier is invalid"
          description="The requested artist profile identifier is not valid."
          action={
            <LinkButton to="/people" variant="secondary" size="sm">
              Explore People Discovery
            </LinkButton>
          }
        />
      </section>
    )
  }

  return <PersonDetailsContent key={personId} personId={personId} />
}
