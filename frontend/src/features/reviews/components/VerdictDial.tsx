import { VERDICT_CONFIG } from '@/features/reviews/constants/verdicts'
import {
  REVIEW_VERDICTS,
  type KagoraMeterStatus,
  type ReviewVerdict,
} from '@/features/reviews/types/review.types'

interface VerdictDialProps {
  status: KagoraMeterStatus
  overallVerdict: ReviewVerdict | null
}

interface ArcSegment {
  verdict: ReviewVerdict
  startDeg: number
  endDeg: number
  midDeg: number
}

const CX = 130
const CY = 124
const RADIUS = 90
const RIM_RADIUS = 99
const OUTER_RING_RADIUS = 107
const INNER_RING_RADIUS = 74

const SEGMENTS: ArcSegment[] = [
  { verdict: REVIEW_VERDICTS[0], startDeg: 174, endDeg: 219, midDeg: 196.5 },
  { verdict: REVIEW_VERDICTS[1], startDeg: 223, endDeg: 268, midDeg: 245.5 },
  { verdict: REVIEW_VERDICTS[2], startDeg: 272, endDeg: 317, midDeg: 294.5 },
  { verdict: REVIEW_VERDICTS[3], startDeg: 321, endDeg: 366, midDeg: 343.5 },
]

function polarToCartesian(cx: number, cy: number, radius: number, angleDeg: number) {
  const rad = (angleDeg * Math.PI) / 180
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  }
}

function describeArc(
  cx: number,
  cy: number,
  radius: number,
  startDeg: number,
  endDeg: number,
): string {
  const start = polarToCartesian(cx, cy, radius, startDeg)
  const end = polarToCartesian(cx, cy, radius, endDeg)
  const largeArcFlag = endDeg - startDeg <= 180 ? 0 : 1
  return `M ${start.x.toFixed(2)} ${start.y.toFixed(2)} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`
}

export function VerdictDial({ status, overallVerdict }: VerdictDialProps) {
  const isUnrated = status === 'UNRATED' || !overallVerdict
  const activeSegment = SEGMENTS.find((seg) => seg.verdict === overallVerdict) ?? null
  const activeConfig = overallVerdict ? VERDICT_CONFIG[overallVerdict] : null

  // Needle starts upright (270 deg) and rotates smoothly to the active verdict midpoint.
  const needleRotationDeg = activeSegment ? activeSegment.midDeg - 270 : -96
  const needleColor =
    isUnrated
      ? '#6F6A64'
      : activeConfig?.isRoyal
        ? '#D8BC79'
        : activeConfig?.hex ?? '#C7C3B8'

  const tickAngles = [174, 196.5, 221, 245.5, 270, 294.5, 319, 343.5, 366]

  return (
    <div className="relative mx-auto w-full max-w-[240px] sm:max-w-[256px]">
      <svg
        viewBox="0 0 260 148"
        role="img"
        aria-label={
          isUnrated
            ? 'Kagora Dial unrated'
            : `Kagora Dial pointing to ${activeConfig?.label ?? ''}`
        }
        className="block h-auto w-full overflow-visible select-none"
      >
        {/* Subtle vintage cinema-seal concentric hairlines */}
        <path
          d={describeArc(CX, CY, OUTER_RING_RADIUS, 170, 370)}
          fill="none"
          stroke={
            activeConfig?.isRoyal
              ? 'rgba(216, 188, 121, 0.24)'
              : 'rgba(199, 195, 184, 0.14)'
          }
          strokeWidth="1"
        />

        <path
          d={describeArc(CX, CY, INNER_RING_RADIUS, 174, 366)}
          fill="none"
          stroke="rgba(199, 195, 184, 0.1)"
          strokeWidth="1"
          strokeDasharray={status === 'PROVISIONAL' ? '3 4' : undefined}
        />

        {/* Restrained outer perimeter ticks */}
        {tickAngles.map((angle, idx) => {
          const isMajor = idx % 2 === 0
          const outer = polarToCartesian(CX, CY, OUTER_RING_RADIUS, angle)
          const inner = polarToCartesian(
            CX,
            CY,
            isMajor ? OUTER_RING_RADIUS - 5.5 : OUTER_RING_RADIUS - 3,
            angle,
          )
          return (
            <line
              key={angle}
              x1={inner.x.toFixed(2)}
              y1={inner.y.toFixed(2)}
              x2={outer.x.toFixed(2)}
              y2={outer.y.toFixed(2)}
              stroke={
                isMajor ? 'rgba(199, 195, 184, 0.28)' : 'rgba(199, 195, 184, 0.14)'
              }
              strokeWidth="1"
              strokeLinecap="round"
            />
          )
        })}

        {/* Four categorical verdict arc segments */}
        {SEGMENTS.map((segment) => {
          const config = VERDICT_CONFIG[segment.verdict]
          const isActive = !isUnrated && segment.verdict === overallVerdict
          const baseOpacity = isUnrated ? 0.26 : isActive ? 1 : 0.34
          const arcPath = describeArc(
            CX,
            CY,
            RADIUS,
            segment.startDeg,
            segment.endDeg,
          )

          return (
            <g key={segment.verdict}>
              <path
                d={arcPath}
                fill="none"
                stroke={config.dialStroke}
                strokeWidth={isActive ? 11 : 9}
                strokeLinecap="butt"
                opacity={baseOpacity}
                className="transition-opacity duration-300"
              />

              {/* Antique imperial-gold edge trim on Absolute Cinema segment */}
              {config.dialRimStroke ? (
                <path
                  d={describeArc(
                    CX,
                    CY,
                    RIM_RADIUS - 2,
                    segment.startDeg,
                    segment.endDeg,
                  )}
                  fill="none"
                  stroke={config.dialRimStroke}
                  strokeWidth={isActive ? 1.6 : 1.1}
                  opacity={isUnrated ? 0.3 : isActive ? 0.95 : 0.45}
                  className="transition-opacity duration-300"
                />
              ) : null}
            </g>
          )
        })}

        {/* Resting horizon baseline ticks */}
        <line
          x1="34"
          y1={CY + 8}
          x2="62"
          y2={CY + 8}
          stroke="rgba(199, 195, 184, 0.12)"
          strokeWidth="1"
        />
        <line
          x1="198"
          y1={CY + 8}
          x2="226"
          y2={CY + 8}
          stroke="rgba(199, 195, 184, 0.12)"
          strokeWidth="1"
        />

        {/* Instrument pointer needle */}
        <g
          style={{
            transformOrigin: `${CX}px ${CY}px`,
            transform: `rotate(${needleRotationDeg}deg)`,
          }}
          className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        >
          <line
            x1={CX}
            y1={CY}
            x2={CX}
            y2={CY - 66}
            stroke={needleColor}
            strokeWidth="1.75"
            strokeLinecap="round"
            opacity={isUnrated ? 0.35 : status === 'PROVISIONAL' ? 0.78 : 0.95}
          />
          <circle
            cx={CX}
            cy={CY - 66}
            r="2"
            fill={needleColor}
            opacity={isUnrated ? 0.35 : 0.95}
          />
        </g>

        {/* Center instrument pivot jewel */}
        <circle
          cx={CX}
          cy={CY}
          r="6.5"
          fill="#12161F"
          stroke={
            activeConfig?.isRoyal
              ? '#D8BC79'
              : isUnrated
                ? 'rgba(199, 195, 184, 0.25)'
                : needleColor
          }
          strokeWidth="1.5"
        />
        <circle
          cx={CX}
          cy={CY}
          r="2.2"
          fill={
            activeConfig?.isRoyal
              ? '#F1DDAE'
              : isUnrated
                ? '#6F6A64'
                : '#E9E6DF'
          }
        />
      </svg>
    </div>
  )
}
