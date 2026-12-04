import { PiCheck } from 'react-icons/pi'
import {
  VERDICT_CONFIG,
} from '@/features/reviews/constants/verdicts'
import {
  REVIEW_VERDICTS,
  type ReviewVerdict,
} from '@/features/reviews/types/review.types'
import { cn } from '@/lib/cn'

interface VerdictSelectorProps {
  value: ReviewVerdict | null
  disabled?: boolean
  onChange: (verdict: ReviewVerdict) => void
}

export function VerdictSelector({
  value,
  disabled = false,
  onChange,
}: VerdictSelectorProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Select verdict"
      className="grid grid-cols-2 gap-2 lg:grid-cols-4"
    >
      {REVIEW_VERDICTS.map((verdictKey) => {
        const config = VERDICT_CONFIG[verdictKey]
        const selected = value === verdictKey

        return (
          <button
            key={verdictKey}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(verdictKey)}
            className={cn(
              'inline-flex min-h-[42px] cursor-pointer items-center justify-between gap-2 rounded-[4px] border px-3 py-2 text-left text-xs font-medium transition-[transform,border-color,background-color,color,filter] duration-200 hover:-translate-y-[1px] motion-reduce:transition-none motion-reduce:hover:translate-y-0 disabled:cursor-not-allowed disabled:opacity-55',
              selected ? config.selectorSelectedClass : config.selectorIdleClass,
            )}
          >
            <span className="flex min-w-0 items-center gap-2">
              <span
                aria-hidden="true"
                style={config.swatchStyle}
                className="h-2 w-2 shrink-0 rounded-full border"
              />
              <span className="truncate">{config.label}</span>
            </span>

            {selected ? (
              <PiCheck
                aria-hidden="true"
                className={cn(
                  'h-3.5 w-3.5 shrink-0',
                  config.isRoyal ? 'text-[#D8BC79]' : 'opacity-90',
                )}
              />
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
