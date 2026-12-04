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
const RADIUS = 91
const RIM_RADIUS = 100
const INNER_RIM_RADIUS = 83
const OUTER_RING_RADIUS = 109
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
  const needleColor = isUnrated
    ? '#8F8A81'
    : status === 'PROVISIONAL'
      ? '#D8BC79'
      : '#E5CA87'

  const tickAngles = [174, 196.5, 221, 245.5, 270, 294.5, 319, 343.5, 366]

  return (
    <div className="relative mx-auto w-full max-w-[272px] sm:max-w-[292px]">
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
              ? 'rgba(216, 188, 121, 0.34)'
              : 'rgba(199, 195, 184, 0.22)'
          }
          strokeWidth="1"
        />

        <path
          d={describeArc(CX, CY, INNER_RING_RADIUS, 174, 366)}
          fill="none"
          stroke="rgba(199, 195, 184, 0.16)"
          strokeWidth="1"
          strokeDasharray={status === 'PROVISIONAL' ? '3 4' : undefined}
        />

        {/* Restrained outer perimeter ticks: major boundaries accented, midpoints subtle */}
        {tickAngles.map((angle, idx) => {
          const isMajor = idx % 2 === 0
          const outer = polarToCartesian(CX, CY, OUTER_RING_RADIUS, angle)
          const inner = polarToCartesian(
            CX,
            CY,
            isMajor ? OUTER_RING_RADIUS - 7 : OUTER_RING_RADIUS - 3.5,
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
                isMajor
                  ? activeConfig?.isRoyal
                    ? 'rgba(216, 188, 121, 0.52)'
                    : 'rgba(233, 230, 223, 0.44)'
                  : 'rgba(199, 195, 184, 0.22)'
              }
              strokeWidth={isMajor ? '1.25' : '1'}
              strokeLinecap="round"
            />
          )
        })}

        {/* Four categorical verdict arc segments */}
        {SEGMENTS.map((segment) => {
          const config = VERDICT_CONFIG[segment.verdict]
          const isActive = !isUnrated && segment.verdict === overallVerdict
          const baseOpacity = isUnrated ? 0.42 : isActive ? 1 : 0.58
          const arcPath = describeArc(
            CX,
            CY,
            RADIUS,
            segment.startDeg,
            segment.endDeg,
          )

          return (
            <g key={segment.verdict}>
              {/* Subtle backing accent under active segment only for crisp separation */}
              {isActive ? (
                <path
                  d={arcPath}
                  fill="none"
                  stroke={config.isRoyal ? '#D8BC79' : config.dialStroke}
                  strokeWidth={16}
                  strokeLinecap="butt"
                  opacity={config.isRoyal ? 0.16 : 0.14}
                />
              ) : null}

              <path
                d={arcPath}
                fill="none"
                stroke={config.dialStroke}
                strokeWidth={isActive ? 13 : 9.5}
                strokeLinecap="butt"
                opacity={baseOpacity}
                className="transition-opacity duration-300"
              />

              {/* Antique imperial-gold edge trim on Absolute Cinema segment */}
              {config.dialRimStroke ? (
                <>
                  <path
                    d={describeArc(
                      CX,
                      CY,
                      RIM_RADIUS - 1.5,
                      segment.startDeg,
                      segment.endDeg,
                    )}
                    fill="none"
                    stroke={config.dialRimStroke}
                    strokeWidth={isActive ? 1.9 : 1.25}
                    opacity={isUnrated ? 0.45 : isActive ? 1 : 0.65}
                    className="transition-opacity duration-300"
                  />
                  {isActive ? (
                    <path
                      d={describeArc(
                        CX,
                        CY,
                        INNER_RIM_RADIUS,
                        segment.startDeg,
                        segment.endDeg,
                      )}
                      fill="none"
                      stroke="#B58A3A"
                      strokeWidth="0.9"
                      opacity="0.72"
                    />
                  ) : null}
                </>
              ) : null}
            </g>
          )
        })}

        {/* Resting horizon baseline ticks */}
        <line
          x1="32"
          y1={CY + 8}
          x2="60"
          y2={CY + 8}
          stroke="rgba(199, 195, 184, 0.2)"
          strokeWidth="1"
        />
        <line
          x1="200"
          y1={CY + 8}
          x2="228"
          y2={CY + 8}
          stroke="rgba(199, 195, 184, 0.2)"
          strokeWidth="1"
        />

        {/* Crisp champagne-gold tapered instrument needle */}
        <g
          style={{
            transformOrigin: `${CX}px ${CY}px`,
            transform: `rotate(${needleRotationDeg}deg)`,
          }}
          className="transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
        >
          <polygon
            points={`${CX - 2.4},${CY + 8} ${CX - 1.5},${CY} ${CX},${CY - 71} ${CX + 1.5},${CY} ${CX + 2.4},${CY + 8}`}
            fill={needleColor}
            opacity={isUnrated ? 0.42 : status === 'PROVISIONAL' ? 0.88 : 1}
          />
          <circle
            cx={CX}
            cy={CY - 71}
            r="1.7"
            fill={isUnrated ? '#8F8A81' : '#F1DDAE'}
            opacity={isUnrated ? 0.45 : 1}
          />
        </g>

        {/* Defined antique-instrument central pivot */}
        <circle
          cx={CX}
          cy={CY}
          r="8.5"
          fill="#12161F"
          stroke={isUnrated ? 'rgba(199, 195, 184, 0.35)' : '#D8BC79'}
          strokeWidth="1.6"
        />
        <circle
          cx={CX}
          cy={CY}
          r="5.2"
          fill="none"
          stroke={isUnrated ? 'rgba(199, 195, 184, 0.2)' : 'rgba(181, 138, 58, 0.65)'}
          strokeWidth="0.9"
        />
        <circle
          cx={CX}
          cy={CY}
          r="2.6"
          fill={isUnrated ? '#9B968E' : '#F1DDAE'}
        />
      </svg>
    </div>
  )
}
