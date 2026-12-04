import { useState, type RefObject } from 'react'
import {
  HiOutlinePencil,
  HiOutlinePencilSquare,
  HiOutlineTrash,
} from 'react-icons/hi2'
import { Button } from '@/components/ui/Button'
import { SectionRule } from '@/components/ui/SectionRule'
import { StateFeedback } from '@/components/ui/StateFeedback'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { KagoraDial } from '@/features/reviews/components/KagoraDial'
import { ReviewComposer } from '@/features/reviews/components/ReviewComposer'
import { VerdictBadge } from '@/features/reviews/components/VerdictBadge'
import { useReviewMutations } from '@/features/reviews/hooks/useMovieReviews'
import {
  DEFAULT_INELIGIBLE_ELIGIBILITY,
  getIneligibleReviewNotice,
} from '@/features/reviews/utils/reviewEligibility'
import type {
  KagoraMeterSummary,
  MovieReview,
  ReviewEligibility,
} from '@/features/reviews/types/review.types'

interface MovieReviewsSectionProps {
  tmdbId: number
  reviews: MovieReview[]
  kagoraMeter: KagoraMeterSummary
  eligibility?: ReviewEligibility
  isLoading: boolean
  isError: boolean
  composerOpen: boolean
  autoFocusComposer: boolean
  sectionRef?: RefObject<HTMLElement | null>
  onRetry: () => void
  onOpenComposer: () => void
  onCloseComposer: () => void
  onRequireAuthForReview: () => void
}

function getReviewAuthor(review: MovieReview): {
  id: string
  name: string
  avatar: string | null
} {
  if (typeof review.userId === 'object' && review.userId !== null) {
    return {
      id: review.userId._id,
      name: review.userId.name?.trim() || 'Kagora Member',
      avatar: review.userId.avatar ?? null,
    }
  }

  return {
    id: typeof review.userId === 'string' ? review.userId : '',
    name: 'Kagora Member',
    avatar: null,
  }
}

function formatReviewDate(iso: string): string {
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return ''
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(parsed)
}

function wasEdited(createdAt: string, updatedAt: string): boolean {
  const created = new Date(createdAt).getTime()
  const updated = new Date(updatedAt).getTime()
  if (Number.isNaN(created) || Number.isNaN(updated)) return false
  return updated - created > 60 * 1000
}

function AuthorAvatar({ name, avatar }: { name: string; avatar: string | null }) {
  const [failed, setFailed] = useState(false)
  const initial = name.charAt(0).toUpperCase() || 'K'

  if (!avatar || failed) {
    return (
      <span
        aria-hidden="true"
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-hairline-strong bg-nocturne-elevated text-xs font-medium text-moonstone-secondary"
      >
        {initial}
      </span>
    )
  }

  return (
    <img
      src={avatar}
      alt=""
      onError={() => setFailed(true)}
      className="h-9 w-9 shrink-0 rounded-full border border-hairline-strong object-cover"
    />
  )
}

export function MovieReviewsSection({
  tmdbId,
  reviews,
  kagoraMeter,
  eligibility,
  isLoading,
  isError,
  composerOpen,
  autoFocusComposer,
  sectionRef,
  onRetry,
  onOpenComposer,
  onCloseComposer,
  onRequireAuthForReview,
}: MovieReviewsSectionProps) {
  const authStatus = useAuthStore((state) => state.status)
  const currentUser = useAuthStore((state) => state.user)
  const isAuthenticated = authStatus === 'authenticated' && Boolean(currentUser)

  const { createReview, updateReview, deleteReview } = useReviewMutations(tmdbId)

  const [editingReviewId, setEditingReviewId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const effectiveEligibility = eligibility ?? DEFAULT_INELIGIBLE_ELIGIBILITY
  const isReviewEligible = !isLoading && !isError && effectiveEligibility.eligible
  const ineligibleNotice = !isReviewEligible
    ? getIneligibleReviewNotice(effectiveEligibility)
    : null

  const existingUserReview = isAuthenticated
    ? reviews.find((item) => getReviewAuthor(item).id === currentUser?.id) ?? null
    : null

  const handlePrimaryAction = () => {
    if (!isReviewEligible) {
      return
    }

    if (!isAuthenticated) {
      onRequireAuthForReview()
      return
    }

    if (existingUserReview) {
      setEditingReviewId(existingUserReview._id)
      setConfirmDeleteId(null)
      return
    }

    onOpenComposer()
  }

  const contributionCountLabel =
    reviews.length === 1
      ? '1 contribution'
      : `${reviews.length.toLocaleString()} contributions`

  return (
    <section
      ref={sectionRef}
      aria-labelledby="community-reviews-heading"
      className="mx-auto max-w-7xl border-t border-hairline px-5 py-14 sm:px-8 lg:px-12"
    >
      <SectionRule index="III." label="Community Reviews" />

      <div className="mt-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2
            id="community-reviews-heading"
            className="font-display text-3xl text-moonstone sm:text-4xl"
          >
            Community Notes
          </h2>
          <p className="mt-2 text-sm text-moonstone-secondary">
            Every film leaves a different impression. These are theirs.
            <span className="text-moonstone-subtle">
              {' '}
              &middot; <span className="tabular-nums">{contributionCountLabel}</span>
            </span>
          </p>
        </div>

        {isReviewEligible && !existingUserReview ? (
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handlePrimaryAction}
          >
            <HiOutlinePencilSquare className="h-4 w-4" aria-hidden="true" />
            <span>Write a review</span>
          </Button>
        ) : null}
      </div>

      {!isError ? (
        <KagoraDial
          kagoraMeter={kagoraMeter}
          isLoading={isLoading}
          className="mt-7"
        />
      ) : null}

      {isReviewEligible && isAuthenticated && composerOpen && !existingUserReview ? (
        <div className="mt-7">
          <ReviewComposer
            mode="create"
            isSubmitting={createReview.isPending}
            autoFocus={autoFocusComposer}
            onSubmit={async (payload) => {
              await createReview.mutateAsync(payload)
              onCloseComposer()
            }}
            onCancel={onCloseComposer}
          />
        </div>
      ) : null}

      <div className="mt-8">
        {isLoading ? (
          <div aria-label="Loading reviews" className="space-y-4">
            {Array.from({ length: 3 }, (_, idx) => (
              <div
                key={idx}
                className="h-32 animate-pulse rounded-[4px] border border-hairline bg-nocturne-surface/60"
              />
            ))}
          </div>
        ) : isError ? (
          <StateFeedback
            tone="error"
            eyebrow="Reviews Unavailable"
            title="Could not load community notes"
            description="Reviews for this film could not be fetched right now."
            onRetry={onRetry}
          />
        ) : !isReviewEligible && reviews.length === 0 && ineligibleNotice ? (
          <StateFeedback
            eyebrow={ineligibleNotice.eyebrow}
            title={ineligibleNotice.title}
            description={ineligibleNotice.description}
          />
        ) : reviews.length === 0 ? (
          <StateFeedback
            eyebrow="Empty Ledger"
            title="No community notes yet"
            description={
              isAuthenticated
                ? 'Be the first member to record a verdict and perspective on this film.'
                : 'Sign in to be the first member to leave a review on this film.'
            }
            action={
              !composerOpen ? (
                <Button variant="secondary" size="sm" onClick={handlePrimaryAction}>
                  Write the first review
                </Button>
              ) : null
            }
          />
        ) : (
          <div className="space-y-5">
            {!isReviewEligible && ineligibleNotice ? (
              <StateFeedback
                eyebrow={ineligibleNotice.eyebrow}
                title={ineligibleNotice.title}
                description={ineligibleNotice.description}
              />
            ) : null}
            {reviews.map((item) => {
              const author = getReviewAuthor(item)
              const isOwner = Boolean(isAuthenticated && author.id && author.id === currentUser?.id)
              const isEditingThis =
                isReviewEligible &&
                isOwner &&
                (editingReviewId === item._id ||
                  (composerOpen && existingUserReview?._id === item._id))
              const isConfirmingDelete = isOwner && confirmDeleteId === item._id
              const createdLabel = formatReviewDate(item.createdAt)
              const edited = wasEdited(item.createdAt, item.updatedAt)

              if (isEditingThis) {
                return (
                  <ReviewComposer
                    key={item._id}
                    mode="edit"
                    initialVerdict={item.verdict}
                    initialReview={item.review}
                    isSubmitting={updateReview.isPending}
                    autoFocus={autoFocusComposer || editingReviewId === item._id}
                    onSubmit={async (payload) => {
                      await updateReview.mutateAsync({
                        reviewId: item._id,
                        payload,
                      })
                      setEditingReviewId(null)
                      onCloseComposer()
                    }}
                    onCancel={() => {
                      setEditingReviewId(null)
                      onCloseComposer()
                    }}
                  />
                )
              }

              return (
                <article
                  key={item._id}
                  className="rounded-[4px] border border-hairline bg-nocturne-surface/75 p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <AuthorAvatar name={author.name} avatar={author.avatar} />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium text-moonstone">{author.name}</p>
                          {isOwner ? (
                            <span className="rounded-[3px] border border-hairline-verdant bg-verdant-deep/50 px-1.5 py-0.5 text-[10px] font-medium tracking-[0.08em] text-verdant-soft uppercase">
                              You
                            </span>
                          ) : null}
                        </div>
                        {createdLabel ? (
                          <p className="mt-0.5 text-xs text-moonstone-subtle">
                            {createdLabel}
                            {edited ? ' (edited)' : ''}
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <VerdictBadge verdict={item.verdict} />

                      {isOwner && !isConfirmingDelete ? (
                        <div className="flex items-center gap-1.5">
                          {isReviewEligible ? (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingReviewId(item._id)
                                setConfirmDeleteId(null)
                              }}
                              aria-label="Edit your review"
                              className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[4px] border border-hairline bg-nocturne text-moonstone-muted transition-colors hover:border-verdant-soft/50 hover:text-moonstone"
                            >
                              <HiOutlinePencil className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ) : null}
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item._id)}
                            aria-label="Delete your review"
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[4px] border border-hairline bg-nocturne text-moonstone-muted transition-colors hover:border-ember hover:text-copper"
                          >
                            <HiOutlineTrash className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>

                  <p className="mt-4 text-sm leading-[1.75] whitespace-pre-line break-words text-moonstone-secondary">
                    {item.review}
                  </p>

                  {isConfirmingDelete ? (
                    <div
                      role="alert"
                      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[4px] border border-hairline-ember bg-ember-deep/35 px-4 py-3"
                    >
                      <p className="text-xs text-moonstone-secondary">
                        Permanently delete your review for this film?
                      </p>
                      <div className="flex items-center gap-2">
                        <Button
                          type="button"
                          variant="secondary"
                          size="sm"
                          disabled={deleteReview.isPending}
                          onClick={() => {
                            void deleteReview
                              .mutateAsync(item._id)
                              .then(() => {
                                setConfirmDeleteId(null)
                              })
                              .catch(() => {
                                // Toast notification handled by deleteReview.onError.
                              })
                          }}
                          className="border-ember/70 text-copper hover:border-copper"
                        >
                          {deleteReview.isPending ? 'Deleting...' : 'Confirm delete'}
                        </Button>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={deleteReview.isPending}
                          onClick={() => setConfirmDeleteId(null)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </article>
              )
            })}
          </div>
        )}
      </div>
    </section>
  )
}
