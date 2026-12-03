import { useEffect, useRef } from 'react'
import { HiOutlineArrowPath, HiOutlineSparkles } from 'react-icons/hi2'
import { Button } from '@/components/ui/Button'
import { StateFeedback } from '@/components/ui/StateFeedback'
import { CompanionMarkdown } from '@/features/companion/components/CompanionMarkdown'
import type {
  CompanionActiveStream,
  CompanionMessage,
} from '@/features/companion/types/companion.types'

const STARTER_PROMPTS = [
  'Find me a psychological thriller with a great twist.',
  'Recommend underrated science-fiction films.',
  'What should I watch if I loved Interstellar?',
  'Suggest a lighthearted film for tonight.',
  'Who directed The Prestige, and what else should I watch of theirs?',
  'Recommend atmospheric mystery films from the 1990s.',
] as const

interface CompanionMessageThreadProps {
  messages: CompanionMessage[]
  activeStream: CompanionActiveStream | null
  isLoadingHistory: boolean
  isHistoryError: boolean
  isNotFoundError: boolean
  onRetryHistory: () => void
  onResetToNew: () => void
  onSelectStarterPrompt: (prompt: string) => void
  onRetryStream: () => void
}

export function CompanionMessageThread({
  messages,
  activeStream,
  isLoadingHistory,
  isHistoryError,
  isNotFoundError,
  onRetryHistory,
  onResetToNew,
  onSelectStarterPrompt,
  onRetryStream,
}: CompanionMessageThreadProps) {
  const bottomAnchorRef = useRef<HTMLDivElement | null>(null)

  const streamPhase = activeStream?.phase ?? null
  const streamLength = activeStream?.streamedContent.length ?? 0

  useEffect(() => {
    bottomAnchorRef.current?.scrollIntoView({
      behavior: 'auto',
      block: 'end',
    })
  }, [messages.length, streamPhase, streamLength])

  if (isLoadingHistory) {
    return (
      <div
        aria-label="Loading conversation history"
        className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6"
      >
        <div className="ml-auto h-14 w-3/5 animate-pulse rounded-[4px] border border-hairline bg-nocturne-surface" />
        <div className="space-y-2.5">
          <div className="h-4 w-1/4 animate-pulse bg-nocturne-elevated" />
          <div className="h-4 w-4/5 animate-pulse bg-nocturne-surface" />
          <div className="h-4 w-2/3 animate-pulse bg-nocturne-surface" />
        </div>
      </div>
    )
  }

  if (isHistoryError) {
    return (
      <div className="mx-auto w-full max-w-3xl px-4 py-12 sm:px-6">
        <StateFeedback
          tone="error"
          eyebrow={isNotFoundError ? 'Not Found' : 'Archive Unavailable'}
          title={
            isNotFoundError
              ? 'Conversation could not be found'
              : 'Unable to load conversation history'
          }
          description={
            isNotFoundError
              ? 'This dialogue may have been deleted or its identifier is no longer valid.'
              : 'Kagora could not retrieve messages for this dialogue right now.'
          }
          onRetry={isNotFoundError ? undefined : onRetryHistory}
          action={
            <Button variant="secondary" size="sm" onClick={onResetToNew}>
              Start New Conversation
            </Button>
          }
        />
      </div>
    )
  }

  const hasContent = messages.length > 0 || Boolean(activeStream)

  if (!hasContent) {
    return (
      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-4 py-10 sm:px-6">
        <div className="max-w-xl">
          <p className="text-[11px] font-medium tracking-[0.16em] text-verdant-soft uppercase">
            Conversational Film Discovery
          </p>
          <h1 className="mt-2.5 font-display text-3xl leading-[1.1] text-moonstone sm:text-4xl">
            What kind of cinema are you in the mood for tonight?
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-moonstone-secondary">
            Ask for films by mood, era, director, or thematic echo—or explore titles
            shaped by your personal archive and Kagora&apos;s film catalogue.
          </p>
        </div>

        <div className="mt-8">
          <p className="text-[11px] font-medium tracking-[0.14em] text-moonstone-subtle uppercase">
            Suggested Prompts
          </p>
          <div className="mt-3 grid gap-2.5 sm:grid-cols-2">
            {STARTER_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => onSelectStarterPrompt(prompt)}
                className="cursor-pointer rounded-[4px] border border-hairline bg-nocturne-surface/65 px-4 py-3 text-left text-xs leading-relaxed text-moonstone-secondary transition-colors duration-200 hover:border-hairline-verdant hover:bg-nocturne-elevated/80 hover:text-moonstone"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Avoid duplicating the latest user turn if persisted history already includes it
  // (e.g. after a stream interruption once a refetch completes).
  const lastPersisted = messages[messages.length - 1]
  const showStreamUserTurn =
    Boolean(activeStream?.userPrompt) &&
    !(
      lastPersisted?.role === 'user' &&
      lastPersisted.content.trim() === activeStream?.userPrompt.trim()
    )

  return (
    <div className="mx-auto w-full max-w-3xl space-y-8 px-4 py-6 sm:px-6 sm:py-8">
      {messages.map((msg, idx) =>
        msg.role === 'user' ? (
          <div key={msg._id ?? `user-${idx}`} className="flex justify-end">
            <div className="max-w-[85%] rounded-[4px] border border-hairline-strong bg-nocturne-surface/90 px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words text-moonstone sm:max-w-[75%]">
              {msg.content}
            </div>
          </div>
        ) : (
          <article key={msg._id ?? `assistant-${idx}`} className="max-w-2xl">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-medium tracking-[0.12em] text-verdant-soft uppercase">
              <HiOutlineSparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kagora Companion</span>
            </div>
            <CompanionMarkdown content={msg.content} />
          </article>
        ),
      )}

      {activeStream ? (
        <div className="space-y-8">
          {showStreamUserTurn ? (
            <div className="flex justify-end">
              <div className="max-w-[85%] rounded-[4px] border border-hairline-strong bg-nocturne-surface/90 px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words text-moonstone sm:max-w-[75%]">
                {activeStream.userPrompt}
              </div>
            </div>
          ) : null}

          <article className="max-w-2xl">
            <div className="mb-2 flex items-center gap-2 text-[11px] font-medium tracking-[0.12em] text-verdant-soft uppercase">
              <HiOutlineSparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Kagora Companion</span>
            </div>

            {activeStream.phase === 'thinking' && !activeStream.streamedContent ? (
              <div className="flex items-center gap-2.5 py-2 text-sm text-moonstone-muted">
                <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-verdant-soft motion-reduce:animate-none" />
                <span>Consulting the film archive...</span>
              </div>
            ) : null}

            {activeStream.streamedContent ? (
              <CompanionMarkdown content={activeStream.streamedContent} />
            ) : null}

            {activeStream.phase === 'aborted' ? (
              <p className="mt-4 rounded-[4px] border border-hairline bg-nocturne-surface/65 px-3.5 py-2.5 text-xs text-moonstone-muted">
                Generation stopped. Any incomplete reply above was not saved to conversation history.
              </p>
            ) : null}

            {activeStream.phase === 'error' ? (
              <div
                role="alert"
                className="mt-4 flex flex-col justify-between gap-3 rounded-[4px] border border-hairline border-l-2 border-l-ember bg-nocturne-surface/85 px-4 py-3 sm:flex-row sm:items-center"
              >
                <p className="text-xs leading-relaxed text-moonstone-secondary">
                  {activeStream.errorMessage ||
                    'Could not complete the response. Your draft has been preserved below.'}
                </p>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={onRetryStream}
                  className="shrink-0"
                >
                  <HiOutlineArrowPath className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Retry</span>
                </Button>
              </div>
            ) : null}
          </article>
        </div>
      ) : null}

      <div ref={bottomAnchorRef} className="h-px" aria-hidden="true" />
    </div>
  )
}
