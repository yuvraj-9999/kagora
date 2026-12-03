import type { ReactNode } from 'react'
import { HiOutlineArrowPath } from 'react-icons/hi2'
import { Button } from '@/components/ui/Button'
import { cn } from '@/lib/cn'

interface StateFeedbackProps {
  eyebrow?: string
  title: string
  description?: string
  onRetry?: () => void
  retryLabel?: string
  action?: ReactNode
  tone?: 'neutral' | 'error'
  className?: string
}

export function StateFeedback({
  eyebrow,
  title,
  description,
  onRetry,
  retryLabel = 'Retry',
  action,
  tone = 'neutral',
  className,
}: StateFeedbackProps) {
  return (
    <div
      className={cn(
        'flex flex-col justify-between gap-5 rounded-[4px] border border-hairline bg-nocturne-surface/75 px-6 py-6 sm:flex-row sm:items-center',
        tone === 'error' && 'border-l-2 border-l-ember',
        className,
      )}
    >
      <div className="max-w-xl">
        {eyebrow ? (
          <p className="text-[11px] font-medium tracking-[0.12em] text-moonstone-subtle uppercase">
            {eyebrow}
          </p>
        ) : null}
        <p className="mt-1 font-display text-2xl text-moonstone">{title}</p>
        {description ? (
          <p className="mt-1.5 text-sm leading-relaxed text-moonstone-muted">
            {description}
          </p>
        ) : null}
      </div>

      {onRetry || action ? (
        <div className="flex shrink-0 flex-wrap items-center gap-3">
          {onRetry ? (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              <HiOutlineArrowPath className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{retryLabel}</span>
            </Button>
          ) : null}
          {action}
        </div>
      ) : null}
    </div>
  )
}
