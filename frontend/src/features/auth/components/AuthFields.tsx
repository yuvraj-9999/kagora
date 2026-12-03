import { useState, type ComponentPropsWithoutRef, type ReactNode } from 'react'
import {
  HiOutlineCheckCircle,
  HiOutlineExclamationCircle,
  HiOutlineExclamationTriangle,
  HiOutlineEye,
  HiOutlineEyeSlash,
  HiOutlineInformationCircle,
} from 'react-icons/hi2'
import { cn } from '@/lib/cn'

interface AuthTextFieldProps
  extends Omit<ComponentPropsWithoutRef<'input'>, 'id'> {
  id: string
  label: string
  error?: string | null
  hint?: string
  leadingIcon?: ReactNode
}

const inputBaseClasses =
  'w-full rounded-[4px] border bg-nocturne/90 py-2.5 text-sm text-moonstone placeholder:text-moonstone-subtle transition-colors duration-200 focus:outline-none disabled:cursor-not-allowed disabled:opacity-55'

export function AuthTextField({
  id,
  label,
  error,
  hint,
  leadingIcon,
  className,
  ...props
}: AuthTextFieldProps) {
  const errorId = error ? `${id}-error` : undefined
  const hintId = hint ? `${id}-hint` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-medium tracking-[0.06em] text-moonstone-secondary uppercase"
      >
        {label}
      </label>

      <div className="relative mt-2">
        {leadingIcon ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-moonstone-subtle"
          >
            {leadingIcon}
          </span>
        ) : null}

        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            inputBaseClasses,
            leadingIcon ? 'pl-10 pr-3.5' : 'px-3.5',
            error
              ? 'border-ember/80 focus:border-copper'
              : 'border-hairline-strong focus:border-verdant-soft',
            className,
          )}
          {...props}
        />
      </div>

      {hint ? (
        <p id={hintId} className="mt-1.5 text-xs text-moonstone-subtle">
          {hint}
        </p>
      ) : null}

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 text-xs break-words text-copper"
        >
          <HiOutlineExclamationCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="min-w-0">{error}</span>
        </p>
      ) : null}
    </div>
  )
}

interface AuthPasswordFieldProps
  extends Omit<ComponentPropsWithoutRef<'input'>, 'id' | 'type'> {
  id: string
  label: string
  error?: string | null
  hint?: string
}

export function AuthPasswordField({
  id,
  label,
  error,
  hint,
  className,
  ...props
}: AuthPasswordFieldProps) {
  const [visible, setVisible] = useState(false)
  const errorId = error ? `${id}-error` : undefined
  const hintId = hint ? `${id}-hint` : undefined
  const describedBy = [errorId, hintId].filter(Boolean).join(' ') || undefined

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-xs font-medium tracking-[0.06em] text-moonstone-secondary uppercase"
      >
        {label}
      </label>

      <div className="relative mt-2">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          aria-invalid={Boolean(error)}
          aria-describedby={describedBy}
          className={cn(
            inputBaseClasses,
            'pl-3.5 pr-11',
            error
              ? 'border-ember/80 focus:border-copper'
              : 'border-hairline-strong focus:border-verdant-soft',
            className,
          )}
          {...props}
        />

        <button
          type="button"
          onClick={() => setVisible((prev) => !prev)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute top-1/2 right-1.5 inline-flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] text-moonstone-muted transition-colors hover:bg-nocturne-elevated hover:text-moonstone"
        >
          {visible ? (
            <HiOutlineEyeSlash className="h-4 w-4" aria-hidden="true" />
          ) : (
            <HiOutlineEye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>

      {hint ? (
        <p id={hintId} className="mt-1.5 text-xs text-moonstone-subtle">
          {hint}
        </p>
      ) : null}

      {error ? (
        <p
          id={errorId}
          role="alert"
          className="mt-1.5 flex items-start gap-1.5 text-xs break-words text-copper"
        >
          <HiOutlineExclamationCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="min-w-0">{error}</span>
        </p>
      ) : null}
    </div>
  )
}

type AlertTone = 'error' | 'warning' | 'success' | 'info'

interface AuthAlertBannerProps {
  tone: AlertTone
  title?: string
  message: string
  action?: ReactNode
  className?: string
}

const alertStyles: Record<AlertTone, string> = {
  error: 'border-hairline-ember border-l-2 border-l-ember bg-ember-deep/35',
  warning: 'border-hairline-ember border-l-2 border-l-copper bg-ember-deep/25',
  success: 'border-hairline-verdant border-l-2 border-l-verdant-soft bg-verdant-deep/45',
  info: 'border-hairline-strong border-l-2 border-l-moonstone-muted bg-nocturne/75',
}

export function AuthAlertBanner({
  tone,
  title,
  message,
  action,
  className,
}: AuthAlertBannerProps) {
  const isAssertive = tone === 'error' || tone === 'warning'

  const icon =
    tone === 'success' ? (
      <HiOutlineCheckCircle className="h-4.5 w-4.5 shrink-0 text-verdant-soft" aria-hidden="true" />
    ) : tone === 'warning' ? (
      <HiOutlineExclamationTriangle className="h-4.5 w-4.5 shrink-0 text-copper" aria-hidden="true" />
    ) : tone === 'error' ? (
      <HiOutlineExclamationCircle className="h-4.5 w-4.5 shrink-0 text-copper" aria-hidden="true" />
    ) : (
      <HiOutlineInformationCircle className="h-4.5 w-4.5 shrink-0 text-moonstone-secondary" aria-hidden="true" />
    )

  return (
    <div
      role={isAssertive ? 'alert' : 'status'}
      aria-live={isAssertive ? 'assertive' : 'polite'}
      className={cn('rounded-[4px] border px-4 py-3.5', alertStyles[tone], className)}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5">{icon}</div>
        <div className="min-w-0 flex-1">
          {title ? (
            <p className="text-xs font-medium tracking-[0.06em] text-moonstone uppercase">
              {title}
            </p>
          ) : null}
          <p
            className={cn(
              'text-sm leading-relaxed break-words text-moonstone-secondary',
              title && 'mt-1',
            )}
          >
            {message}
          </p>
          {action ? <div className="mt-3">{action}</div> : null}
        </div>
      </div>
    </div>
  )
}
