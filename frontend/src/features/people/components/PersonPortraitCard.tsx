import { Link } from 'react-router'
import { PersonPortraitImage } from '@/features/people/components/PersonPortraitImage'
import { cn } from '@/lib/cn'

interface PersonPortraitCardProps {
  id: number
  name: string
  profileUrl: string | null
  subtitle?: string | null
  department?: string | null
  fromPeopleUrl?: string
  fromMovie?: { to: string; title: string }
  className?: string
}

export function PersonPortraitCard({
  id,
  name,
  profileUrl,
  subtitle,
  department,
  fromPeopleUrl,
  fromMovie,
  className,
}: PersonPortraitCardProps) {
  const linkState = fromPeopleUrl
    ? { fromPeople: fromPeopleUrl }
    : fromMovie
      ? { fromMovie }
      : undefined

  return (
    <Link
      to={`/people/${id}`}
      state={linkState}
      className={cn('group block focus-visible:outline-none', className)}
    >
      <div className="relative aspect-[2/3] overflow-hidden rounded-[4px] border border-hairline bg-nocturne-surface transition-[border-color] duration-300 group-hover:border-hairline-verdant group-focus-visible:ring-2 group-focus-visible:ring-verdant-soft">
        <PersonPortraitImage
          url={profileUrl}
          name={name}
          size="card"
          sizes="(max-width: 639px) 46vw, (max-width: 1023px) 30vw, (max-width: 1279px) 22vw, 18vw"
          loading="lazy"
          imageClassName="group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
        />

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-nocturne/75 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        />
      </div>

      <div className="mt-3">
        <h2 className="line-clamp-1 font-sans text-sm font-medium text-moonstone transition-colors duration-200 group-hover:text-verdant-soft">
          {name}
        </h2>

        {department || subtitle ? (
          <p className="mt-1 line-clamp-1 text-xs text-moonstone-muted">
            {department ?? subtitle}
          </p>
        ) : null}
      </div>
    </Link>
  )
}

export function PersonPortraitSkeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={className}>
      <div className="aspect-[2/3] animate-pulse rounded-[4px] border border-hairline bg-nocturne-surface" />
      <div className="mt-3 h-4 w-3/4 animate-pulse bg-nocturne-elevated" />
      <div className="mt-1.5 h-3 w-1/2 animate-pulse bg-nocturne-surface" />
    </div>
  )
}
