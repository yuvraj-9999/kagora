import test, { describe } from 'node:test'
import assert from 'node:assert/strict'
import {
  DEFAULT_INELIGIBLE_ELIGIBILITY,
  formatEligibilityDate,
  getIneligibleReviewNotice,
  parseCalendarDate,
  shouldOpenPendingReviewComposer,
} from '../src/features/reviews/utils/reviewEligibility.ts'

describe('Frontend review eligibility helpers', () => {
  test('parseCalendarDate and formatEligibilityDate avoid timezone shift on YYYY-MM-DD dates', () => {
    assert.equal(parseCalendarDate('2026-02-30'), null)
    assert.equal(parseCalendarDate('2026-12-18')?.toISOString(), '2026-12-18T00:00:00.000Z')
    assert.equal(formatEligibilityDate('2026-12-18'), 'December 18, 2026')
    assert.equal(formatEligibilityDate('2026-01-01'), 'January 1, 2026')
    assert.equal(formatEligibilityDate(null), null)
  })

  test('getIneligibleReviewNotice shows valid upcoming release date and omits date when unavailable', () => {
    const upcoming = getIneligibleReviewNotice({
      eligible: false,
      reason: 'UPCOMING',
      releaseDate: '2026-12-18',
    })
    assert.equal(upcoming.title, "The curtain hasn't risen yet.")
    assert.match(upcoming.description, /December 18, 2026/)

    const missingDate = getIneligibleReviewNotice(DEFAULT_INELIGIBLE_ELIGIBILITY)
    assert.equal(missingDate.title, "The curtain hasn't risen yet.")
    assert.equal(missingDate.description.includes('null'), false)
    assert.equal(missingDate.description.includes('Invalid'), false)

    const cancelled = getIneligibleReviewNotice({
      eligible: false,
      reason: 'CANCELLED',
      releaseDate: null,
    })
    assert.equal(cancelled.title, 'This release was cancelled.')
  })

  test('shouldOpenPendingReviewComposer opens composer after login only when movie is eligible', () => {
    assert.equal(
      shouldOpenPendingReviewComposer('review', {
        eligible: false,
        reason: 'UPCOMING',
        releaseDate: '2026-12-18',
      }),
      false,
    )
    assert.equal(shouldOpenPendingReviewComposer('review', undefined), false)
    assert.equal(
      shouldOpenPendingReviewComposer('review', {
        eligible: true,
        reason: 'ELIGIBLE',
        releaseDate: '2025-11-10',
      }),
      true,
    )
  })
})
