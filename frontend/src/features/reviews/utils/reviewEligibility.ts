import type { ReviewEligibility } from '@/features/reviews/types/review.types'

export const DEFAULT_INELIGIBLE_ELIGIBILITY: ReviewEligibility = {
  eligible: false,
  reason: 'RELEASE_DATE_UNAVAILABLE',
  releaseDate: null,
}

const STRICT_ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/

export function parseCalendarDate(raw: string | null | undefined): Date | null {
  if (typeof raw !== 'string') return null
  const match = STRICT_ISO_DATE_PATTERN.exec(raw.trim())
  if (!match) return null

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const utcDate = new Date(Date.UTC(year, month - 1, day))

  if (
    utcDate.getUTCFullYear() !== year ||
    utcDate.getUTCMonth() !== month - 1 ||
    utcDate.getUTCDate() !== day
  ) {
    return null
  }

  return utcDate
}

export function formatEligibilityDate(raw: string | null | undefined): string | null {
  const date = parseCalendarDate(raw)
  if (!date) return null

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'UTC',
  }).format(date)
}

export function getIneligibleReviewNotice(eligibility: ReviewEligibility): {
  eyebrow: string
  title: string
  description: string
} {
  if (eligibility.reason === 'CANCELLED') {
    return {
      eyebrow: 'Release Cancelled',
      title: 'This release was cancelled.',
      description:
        'Reviews are closed because this film did not receive an official public release.',
    }
  }

  if (eligibility.reason === 'UPCOMING') {
    const formattedDate = formatEligibilityDate(eligibility.releaseDate)
    return {
      eyebrow: 'Awaiting Release',
      title: "The curtain hasn't risen yet.",
      description: formattedDate
        ? `Reviews open when this film receives its first official public release on ${formattedDate}.`
        : 'Reviews open when this film receives its first official public release.',
    }
  }

  return {
    eyebrow: 'Awaiting Release',
    title: "The curtain hasn't risen yet.",
    description:
      'Reviews open when this film receives its first official public release.',
  }
}

export function shouldOpenPendingReviewComposer(
  pendingActionType: string | undefined,
  eligibility: ReviewEligibility | undefined,
): boolean {
  return pendingActionType === 'review' && Boolean(eligibility?.eligible)
}
