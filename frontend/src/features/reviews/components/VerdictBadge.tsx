import { getVerdictConfig } from '@/features/reviews/constants/verdicts'
import type { ReviewVerdict } from '@/features/reviews/types/review.types'
import { cn } from '@/lib/cn'

interface VerdictBadgeProps {
  verdict: ReviewVerdict | string | null | undefined
  className?: string
}

export function VerdictBadge({ verdict, className }: VerdictBadgeProps) {
  const config = getVerdictConfig(verdict)
  if (!config) return null

  return (
    <span
      aria-label={`Verdict: ${config.label}`}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-[4px] border px-2.5 py-1 text-[11px] font-medium tracking-[0.03em]',
        config.badgeClass,
        className,
      )}
    >
      <span
        aria-hidden="true"
        style={config.swatchStyle}
        className="h-1.5 w-1.5 shrink-0 rounded-full border"
      />
      <span>{config.label}</span>
    </span>
  )
}
