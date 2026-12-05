import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  HiOutlineBars3BottomLeft,
  HiOutlinePlus,
} from 'react-icons/hi2'
import {
  isAbortError,
  streamCompanionMessage,
} from '@/features/companion/api/companion.api'
import { CompanionComposer } from '@/features/companion/components/CompanionComposer'
import { CompanionMessageThread } from '@/features/companion/components/CompanionMessageThread'
import { CompanionSidebar } from '@/features/companion/components/CompanionSidebar'
import {
  useConversationDetail,
  useConversationsList,
  useDeleteConversationMutation,
} from '@/features/companion/hooks/useCompanion'
import {
  MAX_COMPANION_MESSAGE_LENGTH,
  OBJECT_ID_REGEX,
  type CompanionActiveStream,
  type CompanionConversation,
} from '@/features/companion/types/companion.types'
import {
  getRateLimitRemainingSeconds,
  isSenseiRateLimitCooldownActive,
  resolveCompanionStreamFailure,
  type SenseiRateLimitState,
} from '@/features/companion/utils/rateLimit'
import { queryKeys } from '@/lib/queryKeys'

function normalizePrefillText(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_COMPANION_MESSAGE_LENGTH)
}

function extractPrefill(searchParams: URLSearchParams): {
  prefillValue: string | null
  prefillSignature: string | null
} {
  const rawPrompt = searchParams.get('prompt')
  const rawFilm = searchParams.get('film')
  if (rawPrompt === null && rawFilm === null) {
    return { prefillValue: null, prefillSignature: null }
  }

  const prefillValue = rawPrompt?.trim()
    ? normalizePrefillText(rawPrompt)
    : rawFilm?.trim()
      ? normalizePrefillText(
          `Tell me about ${rawFilm.trim()} and recommend films with a similar mood.`,
        )
      : null

  return {
    prefillValue,
    prefillSignature: `${rawPrompt ?? ''}|${rawFilm ?? ''}`,
  }
}

export function CompanionPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const queryClient = useQueryClient()

  const rawConversationParam = searchParams.get('c')
  const validConversationId =
    rawConversationParam && OBJECT_ID_REGEX.test(rawConversationParam)
      ? rawConversationParam
      : null
  const isInvalidConversationParam = Boolean(
    rawConversationParam && !validConversationId,
  )

  const { prefillValue, prefillSignature } = extractPrefill(searchParams)

  const [draft, setDraft] = useState(() => prefillValue ?? '')
  const [appliedPrefillSig, setAppliedPrefillSig] = useState<string | null>(
    prefillSignature,
  )
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [activeStream, setActiveStream] = useState<CompanionActiveStream | null>(
    null,
  )
  const [rateLimitState, setRateLimitState] =
    useState<SenseiRateLimitState | null>(null)
  const [cooldownNowMs, setCooldownNowMs] = useState(() => Date.now())
  const [liveAnnouncement, setLiveAnnouncement] = useState('')

  if (prefillSignature !== null && prefillSignature !== appliedPrefillSig) {
    setAppliedPrefillSig(prefillSignature)
    if (prefillValue) {
      setDraft(prefillValue)
      setActiveStream(null)
    }
  }

  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const streamRunIdRef = useRef(0)
  const abortControllerRef = useRef<AbortController | null>(null)

  const conversationsQuery = useConversationsList()
  const detailQuery = useConversationDetail(validConversationId)
  const deleteMutation = useDeleteConversationMutation()

  const cancelActiveStream = useCallback(() => {
    streamRunIdRef.current += 1
    if (abortControllerRef.current) {
      abortControllerRef.current.abort()
      abortControllerRef.current = null
    }
  }, [])

  useEffect(() => {
    return () => {
      cancelActiveStream()
    }
  }, [cancelActiveStream])

  // Consume ?prompt= (CompanionInvitation) or ?film= (FeaturedHero) from URL without auto-sending.
  useEffect(() => {
    if (prefillSignature === null) return

    if (prefillValue) {
      cancelActiveStream()
    }

    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('prompt')
        next.delete('film')
        if (prefillValue) {
          next.delete('c')
        }
        return next
      },
      { replace: true, preventScrollReset: true },
    )
  }, [prefillSignature, prefillValue, setSearchParams, cancelActiveStream])

  const handleCloseMobileSidebar = useCallback(() => {
    setMobileSidebarOpen(false)
  }, [])

  const isStreaming =
    activeStream?.phase === 'thinking' || activeStream?.phase === 'streaming'
  const remainingCooldownSeconds = getRateLimitRemainingSeconds(
    rateLimitState,
    cooldownNowMs,
  )
  const isRateLimitCooldownActive = isSenseiRateLimitCooldownActive(
    rateLimitState,
    cooldownNowMs,
  )

  useEffect(() => {
    const cooldownEndsAtMs = rateLimitState?.cooldownEndsAtMs
    if (cooldownEndsAtMs === null || cooldownEndsAtMs === undefined) {
      return
    }

    const tick = () => {
      const now = Date.now()
      setCooldownNowMs(now)
      if (now >= cooldownEndsAtMs) {
        setRateLimitState(null)
      }
    }

    const timerId = window.setInterval(tick, 500)
    return () => {
      window.clearInterval(timerId)
    }
  }, [rateLimitState])

  const handleSelectConversation = (conversationId: string) => {
    if (conversationId === validConversationId) return
    cancelActiveStream()
    setActiveStream(null)
    setLiveAnnouncement('')
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('c', conversationId)
        next.delete('prompt')
        next.delete('film')
        return next
      },
      { preventScrollReset: true },
    )
  }

  const handleNewConversation = () => {
    cancelActiveStream()
    setActiveStream(null)
    setLiveAnnouncement('')
    if (validConversationId || isInvalidConversationParam) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev)
          next.delete('c')
          return next
        },
        { preventScrollReset: true },
      )
    }
    window.setTimeout(() => {
      textareaRef.current?.focus()
    }, 0)
  }

  const handleDeleteConversation = (conversationId: string) => {
    if (conversationId === validConversationId) {
      cancelActiveStream()
      setActiveStream(null)
    }

    deleteMutation.mutate(conversationId, {
      onSuccess: () => {
        if (conversationId === validConversationId) {
          setSearchParams(
            (prev) => {
              const next = new URLSearchParams(prev)
              next.delete('c')
              return next
            },
            { replace: true, preventScrollReset: true },
          )
        }
      },
    })
  }

  const sendMessage = async (messageText: string, conversationId: string | null) => {
    const trimmed = messageText.trim()
    if (
      !trimmed ||
      trimmed.length > MAX_COMPANION_MESSAGE_LENGTH ||
      isStreaming ||
      isSenseiRateLimitCooldownActive(rateLimitState)
    ) {
      return
    }

    const runId = ++streamRunIdRef.current
    const controller = new AbortController()
    abortControllerRef.current = controller

    const targetKey = conversationId ?? 'new'

    if (messageText === draft) {
      setDraft('')
    }

    setRateLimitState(null)
    setLiveAnnouncement('Sensei is responding.')
    setActiveStream({
      runId,
      targetConversationKey: targetKey,
      userPrompt: trimmed,
      streamedContent: '',
      phase: 'thinking',
    })

    try {
      await streamCompanionMessage({
        message: trimmed,
        conversationId,
        signal: controller.signal,
        onToken: (chunk) => {
          if (streamRunIdRef.current !== runId) return
          setActiveStream((prev) => {
            if (!prev || prev.runId !== runId) return prev
            return {
              ...prev,
              phase: 'streaming',
              streamedContent: prev.streamedContent + chunk,
            }
          })
        },
        onDone: (payload) => {
          if (streamRunIdRef.current !== runId) return
          abortControllerRef.current = null

          queryClient.setQueryData<CompanionConversation>(
            queryKeys.companion.conversation(payload.conversationId),
            (existing) => {
              const baseMessages = existing?.messages ?? []
              return {
                _id: payload.conversationId,
                title: existing?.title ?? trimmed.slice(0, 100),
                summary: existing?.summary ?? '',
                createdAt: existing?.createdAt,
                updatedAt: new Date().toISOString(),
                messages: [
                  ...baseMessages,
                  { role: 'user', content: trimmed },
                  payload.message,
                ],
              }
            },
          )

          if (conversationId !== payload.conversationId) {
            setSearchParams(
              (prev) => {
                const next = new URLSearchParams(prev)
                next.set('c', payload.conversationId)
                return next
              },
              { replace: true, preventScrollReset: true },
            )
          }

          setActiveStream(null)
          setLiveAnnouncement('Response completed.')

          void queryClient.invalidateQueries({
            queryKey: queryKeys.companion.conversations,
          })
          void queryClient.invalidateQueries({
            queryKey: queryKeys.companion.conversation(payload.conversationId),
          })
        },
      })
    } catch (error) {
      if (streamRunIdRef.current !== runId) return
      abortControllerRef.current = null

      if (isAbortError(error) || controller.signal.aborted) {
        setActiveStream((prev) =>
          prev && prev.runId === runId ? { ...prev, phase: 'aborted' } : prev,
        )
        setLiveAnnouncement('Generation stopped.')
        void queryClient.invalidateQueries({
          queryKey: queryKeys.companion.conversations,
        })
        return
      }

      const now = Date.now()
      const failure = resolveCompanionStreamFailure({
        error,
        submittedPrompt: trimmed,
        currentDraft: draft,
        nowMs: now,
      })

      setDraft((currentDraft) =>
        currentDraft.trim() ? currentDraft : failure.restoredDraft,
      )
      setLiveAnnouncement(failure.liveAnnouncement)

      if (failure.kind === 'rate_limit') {
        setActiveStream(null)
        setCooldownNowMs(now)
        setRateLimitState(failure.rateLimitState)
        return
      }

      setActiveStream((prev) =>
        prev && prev.runId === runId
          ? {
              ...prev,
              phase: 'error',
              errorMessage: failure.errorMessage,
            }
          : prev,
      )
      void queryClient.invalidateQueries({
        queryKey: queryKeys.companion.conversations,
      })
    }
  }

  const handleStopGeneration = () => {
    abortControllerRef.current?.abort()
  }

  const handleSelectStarterPrompt = (prompt: string) => {
    setDraft(prompt.slice(0, MAX_COMPANION_MESSAGE_LENGTH))
    textareaRef.current?.focus()
  }

  const handleRetryStream = () => {
    if (!activeStream) return
    const promptToRetry = activeStream.userPrompt
    const retryConversationId =
      activeStream.targetConversationKey === 'new'
        ? null
        : activeStream.targetConversationKey
    void sendMessage(promptToRetry, retryConversationId)
  }

  const currentStreamForActiveView =
    activeStream &&
    activeStream.targetConversationKey === (validConversationId ?? 'new')
      ? activeStream
      : null

  const isDetailNotFound =
    isInvalidConversationParam ||
    (axios.isAxiosError(detailQuery.error) && detailQuery.error.response?.status === 404)

  return (
    <div className="nocturne-companion-chamber flex h-full min-h-0 flex-1 flex-col overflow-hidden lg:flex-row">
      <CompanionSidebar
        conversations={conversationsQuery.data ?? []}
        activeConversationId={validConversationId}
        isLoading={conversationsQuery.isLoading}
        isError={conversationsQuery.isError}
        pendingDeleteId={
          deleteMutation.isPending ? (deleteMutation.variables ?? null) : null
        }
        mobileOpen={mobileSidebarOpen}
        onCloseMobile={handleCloseMobileSidebar}
        onRetryList={() => {
          void conversationsQuery.refetch()
        }}
        onSelectConversation={handleSelectConversation}
        onNewConversation={handleNewConversation}
        onDeleteConversation={handleDeleteConversation}
      />

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        {/* Compact mobile/tablet navigation bar; hidden on desktop where sidebar shows the archive */}
        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-hairline bg-nocturne/60 px-4 py-2.5 backdrop-blur-xs sm:px-6 lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open conversation history"
              className="inline-flex min-h-[38px] items-center gap-2 rounded-[4px] border border-hairline-strong bg-nocturne-surface px-3 text-xs font-medium text-moonstone-secondary transition-colors hover:border-verdant-soft/50 hover:text-moonstone cursor-pointer"
            >
              <HiOutlineBars3BottomLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>History</span>
            </button>
          </div>

          <span className="truncate text-[11px] font-medium tracking-[0.14em] text-verdant-soft uppercase">
            Sensei
          </span>

          <button
            type="button"
            onClick={handleNewConversation}
            className="inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[4px] border border-hairline-strong bg-nocturne-surface/85 px-3 text-xs font-medium text-moonstone-secondary transition-colors hover:border-verdant-soft/50 hover:text-moonstone"
          >
            <HiOutlinePlus className="h-3.5 w-3.5 text-verdant-soft" aria-hidden="true" />
            <span>New</span>
          </button>
        </div>

        {/* Accessible stream status announcements without per-token chatter */}
        <div role="status" aria-live="polite" className="sr-only">
          {liveAnnouncement}
        </div>

        <CompanionMessageThread
          conversationKey={validConversationId ?? 'new'}
          messages={validConversationId ? detailQuery.data?.messages ?? [] : []}
          activeStream={currentStreamForActiveView}
          isLoadingHistory={Boolean(validConversationId && detailQuery.isLoading)}
          isHistoryError={Boolean(
            isInvalidConversationParam ||
              (validConversationId && detailQuery.isError),
          )}
          isNotFoundError={isDetailNotFound}
          onRetryHistory={() => {
            void detailQuery.refetch()
          }}
          onResetToNew={handleNewConversation}
          onSelectStarterPrompt={handleSelectStarterPrompt}
          onRetryStream={handleRetryStream}
        />

        <CompanionComposer
          draft={draft}
          isStreaming={isStreaming}
          disabled={isInvalidConversationParam || Boolean(validConversationId && detailQuery.isError)}
          rateLimitMessage={rateLimitState?.message ?? null}
          cooldownSeconds={
            isRateLimitCooldownActive ? remainingCooldownSeconds : null
          }
          textareaRef={textareaRef}
          onDraftChange={setDraft}
          onSend={() => {
            void sendMessage(draft, validConversationId)
          }}
          onStop={handleStopGeneration}
        />
      </div>
    </div>
  )
}
