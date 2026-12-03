import { Fragment } from 'react'
import { HiOutlineStar } from 'react-icons/hi2'
import { cn } from '@/lib/cn'
import { formatRating } from '@/lib/format'

interface MovieMetaLineProps {
  releaseYear?: number | null
  runtimeLabel?: string | null
  directors?: string[]
  rating?: number
  showOutOfTen?: boolean
  language?: string | null
  className?: string
}

export function MovieMetaLine({
  releaseYear,
  runtimeLabel,
  directors,
  rating,
  showOutOfTen = false,
  language,
  className,
}: MovieMetaLineProps) {
  const items: { key: string; node: React.ReactNode }[] = []

  if (releaseYear) {
    items.push({
      key: 'year',
      node: <span className="tabular-nums">{releaseYear}</span>,
    })
  }

  if (runtimeLabel) {
    items.push({
      key: 'runtime',
      node: <span>{runtimeLabel}</span>,
    })
  }

  if (directors && directors.length > 0) {
    items.push({
      key: 'directors',
      node: <span>Directed by {directors.join(', ')}</span>,
    })
  }

  if (language) {
    items.push({
      key: 'language',
      node: <span className="uppercase tracking-[0.05em]">{language}</span>,
    })
  }

  if (typeof rating === 'number' && rating > 0) {
    items.push({
      key: 'rating',
      node: (
        <span className="inline-flex items-center gap-1 tabular-nums text-moonstone-secondary">
          <HiOutlineStar className="h-3.5 w-3.5 text-copper" aria-hidden="true" />
          <span>
            {formatRating(rating)}
            {showOutOfTen ? ' / 10' : ''}
          </span>
        </span>
      ),
    })
  }

  if (items.length === 0) {
    return null
  }

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-moonstone-muted',
        className,
      )}
    >
      {items.map((item, idx) => (
        <Fragment key={item.key}>
          {idx > 0 ? (
            <span className="text-moonstone-subtle" aria-hidden="true">
              &middot;
            </span>
          ) : null}
          {item.node}
        </Fragment>
      ))}
    </div>
  )
}
