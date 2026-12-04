import { cn } from '@/lib/cn'

interface KagoraLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg'
  showWordmark?: boolean
  className?: string
}

const sizeMap = {
  xs: 'h-4 w-4',
  sm: 'h-6 w-6',
  md: 'h-7 w-7',
  lg: 'h-9 w-9',
} as const

/**
 * Kagora architectural threshold mark: nested portal arches converging
 * around a quiet central opening above a horizon line.
 */
export function KagoraLogo({
  size = 'md',
  showWordmark = true,
  className,
}: KagoraLogoProps) {
  return (
    <span className={cn('inline-flex items-center gap-3 select-none', className)}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        aria-hidden="true"
        className={cn(sizeMap[size], 'shrink-0')}
      >
        <path
          d="M7 34V18.5C7 11.044 12.82 5 20 5C27.18 5 33 11.044 33 18.5V34"
          stroke="currentColor"
          strokeWidth="1.25"
          className="text-moonstone-muted/50"
        />
        <path
          d="M11.5 34V19.25C11.5 14.141 15.306 10 20 10C24.694 10 28.5 14.141 28.5 19.25V34"
          stroke="currentColor"
          strokeWidth="1.35"
          className="text-moonstone/90"
        />
        <path
          d="M16 34V20C16 17.791 17.791 16 20 16C22.209 16 24 17.791 24 20V34"
          stroke="currentColor"
          strokeWidth="1.35"
          className="text-verdant-soft"
        />
        <line
          x1="20"
          y1="20"
          x2="20"
          y2="34"
          stroke="currentColor"
          strokeWidth="1.1"
          className="text-copper/55"
        />
        <line
          x1="4"
          y1="34"
          x2="36"
          y2="34"
          stroke="currentColor"
          strokeWidth="1.2"
          className="text-moonstone-subtle/75"
        />
      </svg>

      {showWordmark ? (
        <span className="font-sans text-[0.8125rem] font-semibold tracking-[0.26em] text-moonstone uppercase">
          Kagora
        </span>
      ) : null}
    </span>
  )
}
