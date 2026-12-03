import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { HiOutlineArrowRight } from 'react-icons/hi2'
import { cn } from '@/lib/cn'

interface SectionHeaderProps {
  eyebrow: string
  title: ReactNode
  description?: string
  actionLabel?: string
  actionTo?: string
  rightSlot?: ReactNode
  className?: string
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  actionLabel,
  actionTo,
  rightSlot,
  className,
}: SectionHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-col gap-4 border-b border-hairline pb-5 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
    >
      <div className="max-w-2xl">
        <div className="flex items-center gap-2.5">
          <span className="h-px w-4 bg-verdant-muted" aria-hidden="true" />
          <p className="text-[11px] font-medium tracking-[0.14em] text-moonstone-muted uppercase">
            {eyebrow}
          </p>
        </div>

        <h2 className="mt-2 font-display text-3xl leading-[1.08] text-moonstone sm:text-4xl">
          {title}
        </h2>

        {description ? (
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-moonstone-muted">
            {description}
          </p>
        ) : null}
      </div>

      {rightSlot || (actionLabel && actionTo) ? (
        <div className="flex shrink-0 items-center gap-4">
          {rightSlot}
          {actionLabel && actionTo ? (
            <Link
              to={actionTo}
              className="group inline-flex items-center gap-2 text-xs font-medium tracking-[0.04em] text-moonstone-secondary transition-colors hover:text-verdant-soft"
            >
              <span>{actionLabel}</span>
              <HiOutlineArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
