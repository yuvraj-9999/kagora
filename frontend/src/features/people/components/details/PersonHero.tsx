import { Link } from 'react-router'
import { HiOutlineArrowLeft, HiOutlineCalendar, HiOutlineMapPin } from 'react-icons/hi2'
import { PersonPortraitImage } from '@/features/people/components/PersonPortraitImage'
import type { PersonDetails } from '@/features/people/types/person.types'

interface PersonHeroProps {
  person: PersonDetails
  backTo: string
  backLabel: string
}

function parseIsoDate(raw: string | null): Date | null {
  if (!raw) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw.trim())
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null
  }
  return date
}

function formatCalendarDate(raw: string | null): string | null {
  const date = parseIsoDate(raw)
  if (!date) return null
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

function calculateAge(birthdayRaw: string | null, deathdayRaw: string | null): number | null {
  const birth = parseIsoDate(birthdayRaw)
  if (!birth) return null
  const end = deathdayRaw ? parseIsoDate(deathdayRaw) : new Date()
  if (!end) return null

  const endYear = deathdayRaw ? end.getUTCFullYear() : end.getFullYear()
  const endMonth = deathdayRaw ? end.getUTCMonth() : end.getMonth()
  const endDay = deathdayRaw ? end.getUTCDate() : end.getDate()

  let age = endYear - birth.getUTCFullYear()
  const monthDiff = endMonth - birth.getUTCMonth()
  if (monthDiff < 0 || (monthDiff === 0 && endDay < birth.getUTCDate())) {
    age -= 1
  }

  return age >= 0 && age <= 130 ? age : null
}

export function PersonHero({ person, backTo, backLabel }: PersonHeroProps) {
  const formattedBirthday = formatCalendarDate(person.birthday)
  const formattedDeathday = formatCalendarDate(person.deathday)
  const age = calculateAge(person.birthday, person.deathday)

  return (
    <section className="nocturne-atmosphere border-b border-hairline">
      <div className="mx-auto max-w-7xl px-5 pt-8 pb-12 sm:px-8 sm:pt-10 sm:pb-16 lg:px-12 lg:py-16">
        <Link
          to={backTo}
          className="inline-flex items-center gap-2 text-xs font-medium tracking-[0.06em] text-moonstone-secondary uppercase transition-colors hover:text-verdant-soft"
        >
          <HiOutlineArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>{backLabel}</span>
        </Link>

        <div className="mt-8 grid gap-8 md:grid-cols-12 md:items-end lg:gap-12">
          <div className="md:col-span-4 lg:col-span-3">
            <div className="mx-auto w-48 overflow-hidden rounded-[4px] border border-hairline-strong bg-nocturne-surface shadow-[0_24px_56px_-16px_rgba(0,0,0,0.85)] sm:w-56 md:mx-0 md:w-full">
              <div className="aspect-[2/3]">
                <PersonPortraitImage
                  url={person.profileUrl}
                  name={person.name}
                  size="hero"
                  sizes="(max-width: 767px) 224px, 280px"
                  loading="eager"
                  fetchPriority="high"
                />
              </div>
            </div>
          </div>

          <div className="min-w-0 md:col-span-8 lg:col-span-9">
            {person.knownForDepartment ? (
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <span className="rounded-[4px] border border-hairline-verdant bg-verdant-deep/55 px-2.5 py-1 text-[11px] font-medium tracking-[0.14em] text-verdant-soft uppercase">
                  {person.knownForDepartment}
                </span>
              </div>
            ) : null}

            <h1 className="font-display text-4xl leading-[1.03] break-words text-moonstone sm:text-5xl lg:text-6xl">
              {person.name}
            </h1>

            {person.originalName && person.originalName !== person.name ? (
              <p className="mt-2 text-sm text-moonstone-muted">{person.originalName}</p>
            ) : null}

            {formattedBirthday || formattedDeathday || person.placeOfBirth ? (
              <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 border-t border-hairline pt-5 text-sm text-moonstone-secondary">
                {formattedBirthday ? (
                  <div className="flex items-center gap-2">
                    <HiOutlineCalendar className="h-4 w-4 shrink-0 text-verdant-soft" aria-hidden="true" />
                    <dt className="sr-only">Born</dt>
                    <dd>
                      Born {formattedBirthday}
                      {age !== null && !formattedDeathday ? ` (Age ${age})` : ''}
                    </dd>
                  </div>
                ) : null}

                {formattedDeathday ? (
                  <div className="flex items-center gap-2">
                    <HiOutlineCalendar className="h-4 w-4 shrink-0 text-copper" aria-hidden="true" />
                    <dt className="sr-only">Died</dt>
                    <dd>
                      Died {formattedDeathday}
                      {age !== null ? ` (Aged ${age})` : ''}
                    </dd>
                  </div>
                ) : null}

                {person.placeOfBirth ? (
                  <div className="flex items-center gap-2">
                    <HiOutlineMapPin className="h-4 w-4 shrink-0 text-moonstone-muted" aria-hidden="true" />
                    <dt className="sr-only">Place of birth</dt>
                    <dd>{person.placeOfBirth}</dd>
                  </div>
                ) : null}
              </dl>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  )
}
