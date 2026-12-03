import { useEffect, useId, useRef } from 'react'
import { useNavigate } from 'react-router'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import {
  HiOutlineBookmark,
  HiOutlineHeart,
  HiOutlineKey,
  HiOutlineXMark,
} from 'react-icons/hi2'
import { Button } from '@/components/ui/Button'
import {
  resolveSafeRedirectTarget,
  type PendingMovieAction,
} from '@/features/auth/utils/redirect'

export type AuthPromptAction =
  | 'favorite'
  | 'watchlist'
  | 'review'
  | 'collections'
  | 'companion'

interface PromptCopy {
  eyebrow: string
  heading: string
  body: string
}

const PROMPT_COPY: Record<AuthPromptAction, PromptCopy> = {
  favorite: {
    eyebrow: 'Favourites',
    heading: 'Keep this film close.',
    body: 'Sign in to save films to your personal favourites.',
  },
  watchlist: {
    eyebrow: 'Watchlist',
    heading: 'Save it for another night.',
    body: 'Sign in to add films to your personal watchlist.',
  },
  review: {
    eyebrow: 'Reviews',
    heading: 'Join the conversation.',
    body: 'Sign in to share your perspective and write a review of this film.',
  },
  collections: {
    eyebrow: 'Personal Archive',
    heading: 'Open your private archive.',
    body: 'Sign in to view your saved favourites and watchlist.',
  },
  companion: {
    eyebrow: 'Companion',
    heading: 'Enter the screening chamber.',
    body: 'Sign in to converse with the Kagora Companion.',
  },
}

interface AuthPromptModalProps {
  isOpen: boolean
  action: AuthPromptAction | null
  subjectTitle?: string
  returnTo?: string
  pendingAction?: PendingMovieAction | null
  onClose: () => void
}

function getFocusableElements(container: HTMLElement): HTMLElement[] {
  const selector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',')

  return Array.from(container.querySelectorAll<HTMLElement>(selector)).filter(
    (el) => !el.hasAttribute('disabled') && el.tabIndex !== -1,
  )
}

export function AuthPromptModal({
  isOpen,
  action,
  subjectTitle,
  returnTo = '/',
  pendingAction = null,
  onClose,
}: AuthPromptModalProps) {
  const navigate = useNavigate()
  const prefersReducedMotion = useReducedMotion()
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const previouslyFocusedRef = useRef<HTMLElement | null>(null)

  const titleId = useId()
  const descriptionId = useId()

  useEffect(() => {
    if (!isOpen) return

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const focusTimer = window.setTimeout(() => {
      dialogRef.current
        ?.querySelector<HTMLButtonElement>('[data-primary-auth-action="true"]')
        ?.focus()
    }, 0)

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = getFocusableElements(dialogRef.current)
        if (focusables.length === 0) return

        const first = focusables[0]
        const last = focusables[focusables.length - 1]
        const active = document.activeElement

        if (event.shiftKey) {
          if (active === first || !dialogRef.current.contains(active)) {
            event.preventDefault()
            last?.focus()
          }
        } else if (active === last || !dialogRef.current.contains(active)) {
          event.preventDefault()
          first?.focus()
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)

    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocusedRef.current?.focus()
    }
  }, [isOpen, onClose])

  const activeCopy = PROMPT_COPY[action ?? 'favorite']
  const safeReturnTo = resolveSafeRedirectTarget({ from: returnTo })

  const handleSignIn = () => {
    onClose()
    navigate('/login', {
      state: {
        from: safeReturnTo,
        ...(pendingAction ? { pendingAction } : {}),
      },
    })
  }

  const handleCreateAccount = () => {
    onClose()
    navigate('/register')
  }

  const Icon =
    action === 'watchlist'
      ? HiOutlineBookmark
      : action === 'favorite'
        ? HiOutlineHeart
        : HiOutlineKey

  return (
    <AnimatePresence>
      {isOpen ? (
        <motion.div
          key="auth-prompt-backdrop"
          initial={prefersReducedMotion ? false : { opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
          transition={prefersReducedMotion ? { duration: 0 } : { duration: 0.2 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-end justify-center bg-nocturne/80 p-4 backdrop-blur-sm sm:items-center sm:p-6"
        >
          <motion.div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.24, ease: [0.22, 1, 0.36, 1] }
            }
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md rounded-[4px] border border-hairline-strong bg-nocturne-surface p-6 shadow-[0_24px_60px_rgba(0,0,0,0.7)] sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-hairline-verdant bg-verdant-deep/65 text-verdant-soft">
                  <Icon className="h-4.5 w-4.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[11px] font-medium tracking-[0.14em] text-verdant-soft uppercase">
                    {activeCopy.eyebrow}
                  </p>
                  {subjectTitle ? (
                    <p className="mt-0.5 line-clamp-1 text-xs text-moonstone-muted">
                      {subjectTitle}
                    </p>
                  ) : null}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Dismiss authentication prompt"
                className="-mt-1 -mr-1 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[4px] text-moonstone-muted transition-colors hover:bg-nocturne-elevated hover:text-moonstone"
              >
                <HiOutlineXMark className="h-4.5 w-4.5" aria-hidden="true" />
              </button>
            </div>

            <h2
              id={titleId}
              className="mt-5 font-display text-3xl leading-[1.1] text-moonstone"
            >
              {activeCopy.heading}
            </h2>

            <p
              id={descriptionId}
              className="mt-2.5 text-sm leading-relaxed text-moonstone-secondary"
            >
              {activeCopy.body}
            </p>

            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Button
                data-primary-auth-action="true"
                type="button"
                variant="primary"
                size="md"
                onClick={handleSignIn}
                className="flex-1"
              >
                Sign in
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="md"
                onClick={handleCreateAccount}
                className="flex-1"
              >
                Create account
              </Button>
            </div>
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
