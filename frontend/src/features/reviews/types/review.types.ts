export const REVIEW_VERDICTS = [
  'BRO_NEVER_AGAIN',
  'LOWKEY_GOOD',
  'CERTIFIED_BANGER',
  'ABSOLUTE_CINEMA',
] as const

export type ReviewVerdict = (typeof REVIEW_VERDICTS)[number]

export type KagoraMeterStatus = 'UNRATED' | 'PROVISIONAL' | 'OFFICIAL'

export type ReviewEligibilityReason =
  | 'ELIGIBLE'
  | 'UPCOMING'
  | 'CANCELLED'
  | 'RELEASE_DATE_UNAVAILABLE'

export interface ReviewEligibility {
  eligible: boolean
  reason: ReviewEligibilityReason
  releaseDate: string | null
}

export interface VerdictDistributionEntry {
  count: number
  percentage: number
}

export interface KagoraMeterSummary {
  status: KagoraMeterStatus
  overallVerdict: ReviewVerdict | null
  totalReviews: number
  distribution: Record<ReviewVerdict, VerdictDistributionEntry>
}

export interface ReviewAuthor {
  _id: string
  name: string
  avatar?: string | null
}

export interface MovieReview {
  _id: string
  userId: ReviewAuthor | string | null
  movieId: string
  verdict: ReviewVerdict
  review: string
  createdAt: string
  updatedAt: string
}

export interface MovieReviewsPayload {
  reviews: MovieReview[]
  kagoraMeter: KagoraMeterSummary
  eligibility: ReviewEligibility
}

export interface ReviewPayload {
  verdict: ReviewVerdict
  review: string
}
