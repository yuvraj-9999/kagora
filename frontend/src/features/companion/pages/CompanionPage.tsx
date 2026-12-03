import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import {
  HiOutlineBars3BottomLeft,
  HiOutlinePlus,
} from 'react-icons/hi2'
import {
  CompanionStreamError,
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
      isStreaming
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

    setLiveAnnouncement('Kagora Companion is responding.')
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

      const errorMessage =
        error instanceof CompanionStreamError
          ? error.message
          : 'Could not complete the response. Please try again.'

      setDraft((currentDraft) => (currentDraft.trim() ? currentDraft : trimmed))
      setActiveStream((prev) =>
        prev && prev.runId === runId
          ? {
              ...prev,
              phase: 'error',
              errorMessage,
            }
          : prev,
      )
      setLiveAnnouncement('Response failed.')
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

  const activeConversation = validConversationId
    ? detailQuery.data ??
      conversationsQuery.data?.find((c) => c._id === validConversationId)
    : undefined

  const isDetailNotFound =
    isInvalidConversationParam ||
    (axios.isAxiosError(detailQuery.error) && detailQuery.error.response?.status === 404)

  const headerTitle = validConversationId
    ? activeConversation?.title || 'Dialogue'
    : 'New Conversation'

  return (
    <div className="nocturne-companion-chamber flex min-h-[calc(100dvh-var(--kagora-header-height))] flex-col lg:flex-row">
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

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Compact workspace bar */}
        <div className="flex items-center justify-between gap-3 border-b border-hairline bg-nocturne/75 px-4 py-3 backdrop-blur-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open conversation history"
              className="inline-flex min-h-[38px] min-w-[38px] cursor-pointer items-center justify-center rounded-[4px] border border-hairline-strong bg-nocturne-surface text-moonstone-secondary transition-colors hover:border-verdant-soft/50 hover:text-moonstone lg:hidden"
            >
              <HiOutlineBars3BottomLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="min-w-0">
              <p className="text-[10px] font-medium tracking-[0.14em] text-verdant-soft uppercase">
                Companion V1
              </p>
              <p className="line-clamp-1 font-display text-lg text-moonstone sm:text-xl">
                {headerTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleNewConversation}
            className="inline-flex min-h-[36px] shrink-0 cursor-pointer items-center gap-1.5 rounded-[4px] border border-hairline-strong bg-nocturne-surface/85 px-3 text-xs font-medium text-moonstone-secondary transition-colors hover:border-verdant-soft/50 hover:text-moonstone lg:hidden"
          >
            <HiOutlinePlus className="h-3.5 w-3.5 text-verdant-soft" aria-hidden="true" />
            <span>New</span>
          </button>
        </div>

        {/* Accessible stream status announcements without per-token chatter */}
        <div role="status" aria-live="polite" className="sr-only">
          {liveAnnouncement}
        </div>

        <div className="flex flex-1 flex-col overflow-y-auto">
          <CompanionMessageThread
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
        </div>

        <CompanionComposer
          draft={draft}
          isStreaming={isStreaming}
          disabled={isInvalidConversationParam || Boolean(validConversationId && detailQuery.isError)}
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
