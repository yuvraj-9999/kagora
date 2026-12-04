import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { Button } from '@/components/ui/Button'
import { AuthAlertBanner } from '@/features/auth/components/AuthFields'
import { parseAuthApiError } from '@/features/auth/utils/validation'
import { VerdictSelector } from '@/features/reviews/components/VerdictSelector'
import type {
  ReviewPayload,
  ReviewVerdict,
} from '@/features/reviews/types/review.types'
import { cn } from '@/lib/cn'

interface ReviewComposerProps {
  mode: 'create' | 'edit'
  initialVerdict?: ReviewVerdict | null
  initialReview?: string
  isSubmitting: boolean
  autoFocus?: boolean
  onSubmit: (payload: ReviewPayload) => Promise<void>
  onCancel?: () => void
}

export function ReviewComposer({
  mode,
  initialVerdict = null,
  initialReview = '',
  isSubmitting,
  autoFocus = false,
  onSubmit,
  onCancel,
}: ReviewComposerProps) {
  const [verdict, setVerdict] = useState<ReviewVerdict | null>(initialVerdict)
  const [reviewText, setReviewText] = useState<string>(initialReview)
  const [verdictError, setVerdictError] = useState<string | null>(null)
  const [textError, setTextError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const textareaId = useId()
  const errorId = useId()

  useEffect(() => {
    if (!autoFocus) return
    const timer = window.setTimeout(() => {
      textareaRef.current?.focus()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [autoFocus])

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    const trimmed = reviewText.trim()
    let hasValidationError = false

    if (!verdict) {
      setVerdictError('Please select a verdict before publishing.')
      hasValidationError = true
    } else {
      setVerdictError(null)
    }

    if (trimmed.length < 1) {
      setTextError('Please enter your review before publishing.')
      hasValidationError = true
    } else {
      setTextError(null)
    }

    if (hasValidationError || !verdict) return

    setFormError(null)

    try {
      await onSubmit({ verdict, review: trimmed })
    } catch (error) {
      const parsed = parseAuthApiError(
        error,
        'Unable to save your review right now. Please try again.',
      )

      if (parsed.fieldErrors.verdict || parsed.fieldErrors.review) {
        setVerdictError(parsed.fieldErrors.verdict ?? null)
        setTextError(parsed.fieldErrors.review ?? null)
      } else {
        setFormError(parsed.message)
      }
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="rounded-[4px] border border-hairline-strong bg-nocturne-surface/85 p-5 sm:p-6"
    >
      <h3 className="font-display text-2xl text-moonstone">
        {mode === 'edit' ? 'Edit your review' : 'Write a review'}
      </h3>
      <p className="mt-1 text-xs text-moonstone-muted">
        Choose your verdict and record your notes for the archive.
      </p>

      {formError ? (
        <div className="mt-4">
          <AuthAlertBanner tone="error" message={formError} />
        </div>
      ) : null}

      <div className="mt-5">
        <span className="block text-xs font-medium tracking-[0.06em] text-moonstone-secondary uppercase">
          Verdict
        </span>

        <div className="mt-2.5">
          <VerdictSelector
            value={verdict}
            disabled={isSubmitting}
            onChange={(nextVerdict) => {
              setVerdict(nextVerdict)
              if (verdictError) setVerdictError(null)
              if (formError) setFormError(null)
            }}
          />
        </div>

        {verdictError ? (
          <p role="alert" className="mt-1.5 text-xs text-copper">
            {verdictError}
          </p>
        ) : null}
      </div>

      <div className="mt-5">
        <label
          htmlFor={textareaId}
          className="block text-xs font-medium tracking-[0.06em] text-moonstone-secondary uppercase"
        >
          Review
        </label>
        <textarea
          ref={textareaRef}
          id={textareaId}
          rows={4}
          value={reviewText}
          disabled={isSubmitting}
          aria-invalid={Boolean(textError)}
          aria-describedby={textError ? errorId : undefined}
          placeholder="What stayed with you about the direction, pacing, performances, or atmosphere?"
          onChange={(event) => {
            setReviewText(event.target.value)
            if (textError) setTextError(null)
            if (formError) setFormError(null)
          }}
          className={cn(
            'mt-2 w-full rounded-[4px] border bg-nocturne/90 px-3.5 py-2.5 text-sm leading-relaxed text-moonstone placeholder:text-moonstone-subtle transition-colors focus:outline-none disabled:cursor-not-allowed disabled:opacity-55',
            textError
              ? 'border-ember/80 focus:border-copper'
              : 'border-hairline-strong focus:border-verdant-soft',
          )}
        />
        {textError ? (
          <p id={errorId} role="alert" className="mt-1.5 text-xs text-copper">
            {textError}
          </p>
        ) : null}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <Button type="submit" variant="primary" size="md" disabled={isSubmitting}>
          {isSubmitting
            ? mode === 'edit'
              ? 'Saving changes...'
              : 'Publishing...'
            : mode === 'edit'
              ? 'Save changes'
              : 'Publish review'}
        </Button>

        {onCancel ? (
          <Button
            type="button"
            variant="ghost"
            size="md"
            disabled={isSubmitting}
            onClick={onCancel}
          >
            Cancel
          </Button>
        ) : null}
      </div>
    </form>
  )
}
