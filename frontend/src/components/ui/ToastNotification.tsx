import { useSyncExternalStore } from 'react'
import { Toaster, resolveValue, toast, type Toast, type ToastPosition } from 'react-hot-toast'
import {
  HiOutlineArrowPath,
  HiOutlineCheckCircle,
  HiOutlineExclamationCircle,
  HiOutlineInformationCircle,
  HiOutlineXMark,
} from 'react-icons/hi2'
import { cn } from '@/lib/cn'

function useMediaMatches(query: string): boolean {
  return useSyncExternalStore(
    (onStoreChange) => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return () => {}
      }
      const mediaQuery = window.matchMedia(query)
      mediaQuery.addEventListener('change', onStoreChange)
      return () => mediaQuery.removeEventListener('change', onStoreChange)
    },
    () => {
      if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
        return false
      }
      return window.matchMedia(query).matches
    },
    () => false,
  )
}

interface ToastCardProps {
  t: Toast
  reducedMotion: boolean
}

function ToastCard({ t, reducedMotion }: ToastCardProps) {
  const isError = t.type === 'error'
  const isSuccess = t.type === 'success'
  const isLoading = t.type === 'loading'

  const icon = isSuccess ? (
    <HiOutlineCheckCircle
      className="h-4.5 w-4.5 shrink-0 text-verdant-soft"
      aria-hidden="true"
    />
  ) : isError ? (
    <HiOutlineExclamationCircle
      className="h-4.5 w-4.5 shrink-0 text-copper"
      aria-hidden="true"
    />
  ) : isLoading ? (
    <HiOutlineArrowPath
      className={cn(
        'h-4.5 w-4.5 shrink-0 text-verdant-soft',
        !reducedMotion && 'animate-spin',
      )}
      aria-hidden="true"
    />
  ) : (
    <HiOutlineInformationCircle
      className="h-4.5 w-4.5 shrink-0 text-moonstone-secondary"
      aria-hidden="true"
    />
  )

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live={isError ? 'assertive' : 'polite'}
      aria-atomic="true"
      className={cn(
        'pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-[4px] border bg-nocturne-surface/95 px-4 py-3 text-moonstone shadow-[0_14px_38px_rgba(0,0,0,0.55)] backdrop-blur-md',
        isSuccess && 'border-hairline-verdant border-l-2 border-l-verdant-soft',
        isError && 'border-hairline-ember border-l-2 border-l-ember',
        !isSuccess && !isError && 'border-hairline-strong',
        reducedMotion
          ? t.visible
            ? 'opacity-100'
            : 'opacity-0'
          : [
              'transition-all duration-200 ease-[var(--kagora-ease-cinema)]',
              t.visible ? 'translate-y-0 opacity-100' : 'translate-y-2 opacity-0',
            ],
      )}
    >
      <div className="mt-0.5">{icon}</div>

      <div className="min-w-0 flex-1 text-sm leading-snug text-moonstone-secondary">
        {resolveValue(t.message, t)}
      </div>

      {!isLoading ? (
        <button
          type="button"
          onClick={() => toast.dismiss(t.id)}
          aria-label="Dismiss notification"
          className="-my-1 -mr-1 inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[4px] text-moonstone-muted transition-colors hover:bg-nocturne-elevated hover:text-moonstone"
        >
          <HiOutlineXMark className="h-4 w-4" aria-hidden="true" />
        </button>
      ) : null}
    </div>
  )
}

export function KagoraToaster() {
  const isDesktop = useMediaMatches('(min-width: 768px)')
  const reducedMotion = useMediaMatches('(prefers-reduced-motion: reduce)')
  const position: ToastPosition = isDesktop ? 'bottom-right' : 'bottom-center'

  return (
    <Toaster
      position={position}
      gutter={10}
      containerStyle={{
        bottom: 'calc(1rem + env(safe-area-inset-bottom, 0px))',
        left: '1rem',
        right: '1rem',
      }}
    >
      {(t) => <ToastCard t={t} reducedMotion={reducedMotion} />}
    </Toaster>
  )
}
