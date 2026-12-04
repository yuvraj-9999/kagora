import { VerdictDial } from '@/features/reviews/components/VerdictDial'
import { VerdictDistribution } from '@/features/reviews/components/VerdictDistribution'
import { getVerdictConfig } from '@/features/reviews/constants/verdicts'
import type { KagoraMeterSummary } from '@/features/reviews/types/review.types'
import { cn } from '@/lib/cn'

interface KagoraDialProps {
  kagoraMeter: KagoraMeterSummary
  isLoading?: boolean
  className?: string
}

export function KagoraDial({
  kagoraMeter,
  isLoading = false,
  className,
}: KagoraDialProps) {
  if (isLoading) {
    return (
      <div
        aria-label="Loading Kagora Dial"
        className={cn(
          'rounded-[4px] border border-hairline bg-nocturne-surface/55 p-6 sm:p-7',
          className,
        )}
      >
        <div className="grid gap-8 lg:grid-cols-12 lg:items-center">
          <div className="flex flex-col items-center space-y-3 lg:col-span-5">
            <div className="h-[154px] w-[272px] animate-pulse rounded-[4px] bg-nocturne-elevated/60 sm:w-[292px]" />
            <div className="h-3 w-24 animate-pulse bg-nocturne-elevated" />
            <div className="h-8 w-44 animate-pulse bg-nocturne-elevated" />
          </div>
          <div className="space-y-3 lg:col-span-7">
            <div className="h-2.5 w-full animate-pulse bg-nocturne-elevated" />
            <div className="h-4 w-3/4 animate-pulse bg-nocturne-surface" />
            <div className="h-4 w-2/3 animate-pulse bg-nocturne-surface" />
            <div className="h-4 w-1/2 animate-pulse bg-nocturne-surface" />
          </div>
        </div>
      </div>
    )
  }

  const { status, overallVerdict, totalReviews } = kagoraMeter
  const activeConfig = getVerdictConfig(overallVerdict)
  const isRoyal = Boolean(activeConfig?.isRoyal)
  const isUnrated = status === 'UNRATED' || !activeConfig
  const verdictDisplayText = isUnrated
    ? 'NOT YET RATED'
    : activeConfig.label.toUpperCase()
  const countText =
    totalReviews === 1
      ? '1 COMMUNITY VERDICT'
      : `${totalReviews.toLocaleString()} COMMUNITY VERDICTS`

  return (
    <section
      aria-label="Kagora Dial"
      className={cn(
        'relative overflow-hidden rounded-[4px] border px-5 py-6 sm:px-8 sm:py-7',
        isRoyal
          ? 'border-[#B58A3A]/55 bg-[#30143D]/35 shadow-[inset_0_0_0_1px_rgba(216,188,121,0.16)]'
          : 'border-hairline bg-nocturne-surface/55',
        className,
      )}
    >
      {/* Restrained top hairline detail for Absolute Cinema */}
      {isRoyal ? (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#D8BC79]/80 to-transparent"
        />
      ) : null}

      <div className="grid gap-8 lg:grid-cols-12 lg:items-center lg:gap-10">
        {/* Left: Cinematic Dial + Central Verdict Readout */}
        <div className="flex flex-col items-center text-center lg:col-span-5">
          <VerdictDial status={status} overallVerdict={overallVerdict} />

          <div className="mt-1.5 flex flex-col items-center">
            <p
              className={cn(
                'text-[10px] font-medium tracking-[0.2em] uppercase',
                isRoyal ? 'text-[#D8BC79]' : 'text-moonstone-subtle',
              )}
            >
              Kagora Dial
            </p>

            <p
              className={cn(
                'mt-1.5 font-display text-3xl leading-[1.06] tracking-[-0.01em] sm:text-[2.15rem]',
                isUnrated
                  ? 'text-moonstone-muted'
                  : activeConfig?.headlineTextClass ?? 'text-moonstone',
              )}
            >
              {verdictDisplayText}
            </p>

            <div className="mt-2 flex flex-wrap items-center justify-center gap-2.5">
              <span className="text-[11px] font-medium tracking-[0.14em] text-moonstone-muted uppercase tabular-nums">
                {countText}
              </span>

              {status === 'PROVISIONAL' ? (
                <span
                  className={cn(
                    'rounded-[3px] border px-2 py-0.5 text-[10px] font-medium tracking-[0.12em] uppercase',
                    isRoyal
                      ? 'border-[#B58A3A]/60 bg-[#30143D]/70 text-[#F1DDAE]'
                      : 'border-hairline-strong bg-nocturne/75 text-moonstone-secondary',
                  )}
                >
                  Early Sentiment
                </span>
              ) : null}
            </div>
          </div>
        </div>

        {/* Right: Community Verdict Distribution */}
        <div className="border-t border-hairline pt-6 lg:col-span-7 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-8">
          <VerdictDistribution kagoraMeter={kagoraMeter} />
        </div>
      </div>
    </section>
  )
}
