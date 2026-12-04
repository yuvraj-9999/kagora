import { VERDICT_CONFIG } from '@/features/reviews/constants/verdicts'
import {
  REVIEW_VERDICTS,
  type KagoraMeterSummary,
} from '@/features/reviews/types/review.types'
import { cn } from '@/lib/cn'

interface VerdictDistributionProps {
  kagoraMeter: KagoraMeterSummary
}

export function VerdictDistribution({ kagoraMeter }: VerdictDistributionProps) {
  const { totalReviews, distribution } = kagoraMeter
  const orderedVerdicts = [...REVIEW_VERDICTS].reverse()

  return (
    <div className="w-full">
      <div className="flex items-center justify-between gap-2 text-[11px] font-medium tracking-[0.12em] text-moonstone-subtle uppercase">
        <span>Verdict Distribution</span>
        <span className="tabular-nums">
          {totalReviews > 0 ? '100% of verdicts' : 'Awaiting verdicts'}
        </span>
      </div>

      {/* Compact four-segment proportional distribution bar */}
      <div
        role="img"
        aria-label={
          totalReviews === 0
            ? 'No community verdicts yet'
            : `Distribution: ${REVIEW_VERDICTS.map(
                (v) =>
                  `${VERDICT_CONFIG[v].label} ${distribution[v]?.percentage ?? 0}%`,
              ).join(', ')}`
        }
        className="mt-2.5 flex h-2.5 w-full overflow-hidden rounded-[3px] border border-hairline bg-nocturne/90 p-[1px] gap-[2px]"
      >
        {totalReviews === 0 ? (
          <div className="h-full w-full rounded-[2px] bg-nocturne-elevated/60" />
        ) : (
          REVIEW_VERDICTS.map((verdictKey) => {
            const entry = distribution[verdictKey]
            const count = entry?.count ?? 0
            if (count <= 0) return null

            const config = VERDICT_CONFIG[verdictKey]
            const widthPercent = (count / totalReviews) * 100

            return (
              <div
                key={verdictKey}
                title={`${config.label}: ${count} (${entry?.percentage ?? 0}%)`}
                style={{
                  width: `${widthPercent}%`,
                  background: config.barBackground,
                  boxShadow: config.barBorderColor
                    ? `inset 0 0 0 1px ${config.barBorderColor}`
                    : undefined,
                }}
                className="h-full rounded-[1px] transition-[width] duration-300"
              />
            )
          })
        )}
      </div>

      {/* Compact breakdown ledger */}
      <ul className="mt-4 space-y-2.5">
        {orderedVerdicts.map((verdictKey) => {
          const config = VERDICT_CONFIG[verdictKey]
          const entry = distribution[verdictKey] ?? { count: 0, percentage: 0 }
          const isZero = entry.count === 0

          return (
            <li
              key={verdictKey}
              className="flex items-center justify-between gap-4 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  aria-hidden="true"
                  style={config.swatchStyle}
                  className={cn(
                    'h-2.5 w-2.5 shrink-0 rounded-full border',
                    isZero && totalReviews > 0 ? 'opacity-45' : 'opacity-100',
                  )}
                />
                <span
                  className={cn(
                    'truncate font-medium',
                    isZero && totalReviews > 0
                      ? 'text-moonstone-subtle'
                      : config.isRoyal
                        ? 'text-[#F1DDAE]'
                        : 'text-moonstone-secondary',
                  )}
                >
                  {config.label}
                </span>
              </div>

              <div className="flex shrink-0 items-baseline gap-2.5 tabular-nums">
                <span className="text-[11px] text-moonstone-subtle">
                  ({entry.count.toLocaleString()})
                </span>
                <span
                  className={cn(
                    'w-9 text-right font-medium',
                    isZero
                      ? 'text-moonstone-subtle'
                      : config.isRoyal
                        ? 'text-[#D8BC79]'
                        : 'text-moonstone',
                  )}
                >
                  {entry.percentage}%
                </span>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
