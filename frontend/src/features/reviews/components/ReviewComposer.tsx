import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { HiOutlineStar } from 'react-icons/hi2'
import { Button } from '@/components/ui/Button'
import { AuthAlertBanner } from '@/features/auth/components/AuthFields'
import { parseAuthApiError } from '@/features/auth/utils/validation'
import type { ReviewPayload } from '@/features/reviews/types/review.types'
import { cn } from '@/lib/cn'

interface ReviewComposerProps {
  mode: 'create' | 'edit'
  initialRating?: number
  initialReview?: string
  isSubmitting: boolean
  autoFocus?: boolean
  onSubmit: (payload: ReviewPayload) => Promise<void>
  onCancel?: () => void
}

const RATING_SCALE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const

export function ReviewComposer({
  mode,
  initialRating = 8,
  initialReview = '',
  isSubmitting,
  autoFocus = false,
  onSubmit,
  onCancel,
}: ReviewComposerProps) {
  const [rating, setRating] = useState<number>(initialRating)
  const [reviewText, setReviewText] = useState<string>(initialReview)
  const [ratingError, setRatingError] = useState<string | null>(null)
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

    if (!Number.isFinite(rating) || rating < 1 || rating > 10) {
      setRatingError('Select a rating from 1 to 10.')
      hasValidationError = true
    } else {
      setRatingError(null)
    }

    if (trimmed.length < 1) {
      setTextError('Please enter your review before publishing.')
      hasValidationError = true
    } else {
      setTextError(null)
    }

    if (hasValidationError) return

    setFormError(null)

    try {
      await onSubmit({ rating, review: trimmed })
    } catch (error) {
      const parsed = parseAuthApiError(
        error,
        'Unable to save your review right now. Please try again.',
      )

      if (parsed.fieldErrors.rating || parsed.fieldErrors.review) {
        setRatingError(parsed.fieldErrors.rating ?? null)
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
        Rate the film from 1 to 10 and record your notes for the archive.
      </p>

      {formError ? (
        <div className="mt-4">
          <AuthAlertBanner tone="error" message={formError} />
        </div>
      ) : null}

      <div className="mt-5">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium tracking-[0.06em] text-moonstone-secondary uppercase">
            Rating
          </span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-moonstone tabular-nums">
            <HiOutlineStar className="h-3.5 w-3.5 text-copper" aria-hidden="true" />
            <span>{rating} / 10</span>
          </span>
        </div>

        <div
          role="radiogroup"
          aria-label="Rating out of 10"
          className="mt-2.5 grid grid-cols-5 gap-1.5 sm:grid-cols-10"
        >
          {RATING_SCALE.map((value) => {
            const selected = rating === value
            return (
              <button
                key={value}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={isSubmitting}
                onClick={() => {
                  setRating(value)
                  if (ratingError) setRatingError(null)
                }}
                className={cn(
                  'min-h-[38px] cursor-pointer rounded-[4px] border text-xs font-medium tabular-nums transition-colors disabled:cursor-not-allowed disabled:opacity-55',
                  selected
                    ? 'border-verdant-muted bg-verdant text-moonstone'
                    : 'border-hairline-strong bg-nocturne text-moonstone-muted hover:border-verdant-soft/45 hover:text-moonstone',
                )}
              >
                {value}
              </button>
            )
          })}
        </div>

        {ratingError ? (
          <p role="alert" className="mt-1.5 text-xs text-copper">
            {ratingError}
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
