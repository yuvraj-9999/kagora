import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { cn } from '@/lib/cn'

export interface FloatingProjectionRailState {
  activeIndex: number
  canScrollLeft: boolean
  canScrollRight: boolean
  scrollPrev: () => void
  scrollNext: () => void
  scrollToIndex: (index: number) => void
}

interface FloatingProjectionReelProps<T> {
  items: T[]
  getItemKey: (item: T, index: number) => string | number
  renderItem: (item: T, state: { isActive: boolean; index: number }) => ReactNode
  ariaLabel: string
  fadeFromClassName?: string
  onStateChange?: (state: FloatingProjectionRailState) => void
  className?: string
}

const reelEase = [0.22, 1, 0.36, 1] as const

export function FloatingProjectionReel<T>({
  items,
  getItemKey,
  renderItem,
  ariaLabel,
  fadeFromClassName = 'from-nocturne-surface',
  onStateChange,
  className,
}: FloatingProjectionReelProps<T>) {
  const prefersReducedMotion = Boolean(useReducedMotion())
  const railRef = useRef<HTMLDivElement | null>(null)
  const itemRefs = useRef<(HTMLDivElement | null)[]>([])
  const rafRef = useRef<number | null>(null)

  const [activeIndex, setActiveIndex] = useState(0)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const activeIndexRef = useRef(0)
  const canScrollLeftRef = useRef(false)
  const canScrollRightRef = useRef(false)

  const measureRail = useCallback(() => {
    const rail = railRef.current
    if (!rail || items.length === 0) return

    const railRect = rail.getBoundingClientRect()
    const railCenterX = railRect.left + railRect.width / 2

    let closestIndex = 0
    let closestDistance = Number.POSITIVE_INFINITY

    for (let i = 0; i < items.length; i++) {
      const el = itemRefs.current[i]
      if (!el) continue

      const rect = el.getBoundingClientRect()
      const itemCenterX = rect.left + rect.width / 2
      const distance = Math.abs(itemCenterX - railCenterX)

      if (distance < closestDistance) {
        closestDistance = distance
        closestIndex = i
      }
    }

    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth)
    const nextCanLeft = rail.scrollLeft > 8
    const nextCanRight = maxScroll - rail.scrollLeft > 8

    if (closestIndex !== activeIndexRef.current) {
      activeIndexRef.current = closestIndex
      setActiveIndex(closestIndex)
    }
    if (nextCanLeft !== canScrollLeftRef.current) {
      canScrollLeftRef.current = nextCanLeft
      setCanScrollLeft(nextCanLeft)
    }
    if (nextCanRight !== canScrollRightRef.current) {
      canScrollRightRef.current = nextCanRight
      setCanScrollRight(nextCanRight)
    }
  }, [items.length])

  const scheduleMeasure = useCallback(() => {
    if (rafRef.current !== null) return
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null
      measureRail()
    })
  }, [measureRail])

  const scrollToIndex = useCallback(
    (targetIndex: number) => {
      const rail = railRef.current
      if (!rail || items.length === 0) return

      const clampedIndex = Math.max(0, Math.min(targetIndex, items.length - 1))
      const el = itemRefs.current[clampedIndex]
      if (!el) return

      const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth)
      const targetLeft = Math.max(
        0,
        Math.min(
          maxScroll,
          el.offsetLeft + el.offsetWidth / 2 - rail.clientWidth / 2,
        ),
      )

      rail.scrollTo({
        left: targetLeft,
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      })
    },
    [items.length, prefersReducedMotion],
  )

  const scrollPrev = useCallback(() => {
    const rail = railRef.current
    if (!rail) return

    const step = rail.clientWidth >= 1024 ? 2 : 1
    const target = Math.max(0, activeIndexRef.current - step)
    const el = itemRefs.current[target]

    if (el) {
      const targetLeft = Math.max(
        0,
        el.offsetLeft + el.offsetWidth / 2 - rail.clientWidth / 2,
      )
      // If centering target wouldn't move left (e.g., near start edge), step directly to 0
      if (targetLeft >= rail.scrollLeft - 4) {
        rail.scrollTo({
          left: Math.max(0, rail.scrollLeft - rail.clientWidth * 0.65),
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
        })
        return
      }
    }

    scrollToIndex(target)
  }, [prefersReducedMotion, scrollToIndex])

  const scrollNext = useCallback(() => {
    const rail = railRef.current
    if (!rail) return

    const step = rail.clientWidth >= 1024 ? 2 : 1
    const target = Math.min(items.length - 1, activeIndexRef.current + step)
    const el = itemRefs.current[target]
    const maxScroll = Math.max(0, rail.scrollWidth - rail.clientWidth)

    if (el) {
      const targetLeft = Math.min(
        maxScroll,
        el.offsetLeft + el.offsetWidth / 2 - rail.clientWidth / 2,
      )
      if (targetLeft <= rail.scrollLeft + 4) {
        rail.scrollTo({
          left: Math.min(maxScroll, rail.scrollLeft + rail.clientWidth * 0.65),
          behavior: prefersReducedMotion ? 'auto' : 'smooth',
        })
        return
      }
    }

    scrollToIndex(target)
  }, [items.length, prefersReducedMotion, scrollToIndex])

  useEffect(() => {
    itemRefs.current.length = items.length
    measureRail()

    const rail = railRef.current
    if (!rail || typeof ResizeObserver === 'undefined') return

    const observer = new ResizeObserver(() => {
      scheduleMeasure()
    })
    observer.observe(rail)

    return () => {
      observer.disconnect()
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current)
        rafRef.current = null
      }
    }
  }, [items.length, measureRail, scheduleMeasure])

  useEffect(() => {
    onStateChange?.({
      activeIndex,
      canScrollLeft,
      canScrollRight,
      scrollPrev,
      scrollNext,
      scrollToIndex,
    })
  }, [
    activeIndex,
    canScrollLeft,
    canScrollRight,
    scrollPrev,
    scrollNext,
    scrollToIndex,
    onStateChange,
  ])

  return (
    <div className={cn('relative -mx-5 sm:mx-0', className)}>
      <div
        ref={railRef}
        onScroll={scheduleMeasure}
        role="region"
        aria-label={ariaLabel}
        className="no-scrollbar flex snap-x snap-mandatory items-start gap-4 overflow-x-auto px-[22vw] pt-6 pb-8 sm:gap-6 sm:px-0"
      >
        {items.map((item, index) => {
          const isActive = index === activeIndex

          return (
            <motion.div
              key={getItemKey(item, index)}
              ref={(el) => {
                itemRefs.current[index] = el
              }}
              animate={
                prefersReducedMotion
                  ? { opacity: isActive ? 1 : 0.85 }
                  : {
                      scale: isActive ? 1.05 : 0.96,
                      y: isActive ? -10 : 0,
                      opacity: isActive ? 1 : 0.78,
                    }
              }
              transition={{ duration: 0.35, ease: reelEase }}
              className={cn(
                'relative w-[56vw] shrink-0 snap-center sm:w-[216px] lg:w-[218px]',
                isActive ? 'z-20' : 'z-10',
              )}
            >
              {renderItem(item, { isActive, index })}
            </motion.div>
          )
        })}
      </div>

      {/* Subtle ambient edge fades on tablet & desktop */}
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-y-0 left-0 z-30 hidden w-12 bg-gradient-to-r to-transparent transition-opacity duration-300 sm:block',
          fadeFromClassName,
          canScrollLeft ? 'opacity-90' : 'opacity-0',
        )}
      />
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none absolute inset-y-0 right-0 z-30 hidden w-14 bg-gradient-to-l to-transparent transition-opacity duration-300 sm:block',
          fadeFromClassName,
          canScrollRight ? 'opacity-95' : 'opacity-0',
        )}
      />
    </div>
  )
}
