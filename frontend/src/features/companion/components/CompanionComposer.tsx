import { type FormEvent, type KeyboardEvent } from 'react'
import { HiOutlinePaperAirplane, HiOutlineStop } from 'react-icons/hi2'
import { MAX_COMPANION_MESSAGE_LENGTH } from '@/features/companion/types/companion.types'
import { cn } from '@/lib/cn'

interface CompanionComposerProps {
  draft: string
  isStreaming: boolean
  disabled?: boolean
  textareaRef: React.RefObject<HTMLTextAreaElement | null>
  onDraftChange: (value: string) => void
  onSend: () => void
  onStop: () => void
}

export function CompanionComposer({
  draft,
  isStreaming,
  disabled = false,
  textareaRef,
  onDraftChange,
  onSend,
  onStop,
}: CompanionComposerProps) {
  const trimmedLength = draft.trim().length
  const isTooLong = trimmedLength > MAX_COMPANION_MESSAGE_LENGTH
  const canSend = !isStreaming && !disabled && trimmedLength > 0 && !isTooLong

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (canSend) {
      onSend()
    }
  }

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault()
      if (canSend) {
        onSend()
      }
    }
  }

  return (
    <div className="border-t border-hairline bg-nocturne/95 backdrop-blur-md">
      <form
        onSubmit={handleSubmit}
        className="mx-auto w-full max-w-3xl px-4 py-3.5 sm:px-6 sm:py-4"
      >
        <div className="rounded-[4px] border border-hairline-strong bg-nocturne-surface/90 p-2.5 transition-colors focus-within:border-verdant-soft">
          <label htmlFor="companion-composer-input" className="sr-only">
            Ask Kagora Companion about films
          </label>
          <textarea
            ref={textareaRef}
            id="companion-composer-input"
            rows={2}
            value={draft}
            disabled={disabled || isStreaming}
            maxLength={MAX_COMPANION_MESSAGE_LENGTH}
            onChange={(event) => onDraftChange(event.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask for a mood, film recommendation, director, or twist..."
            className="max-h-40 min-h-[52px] w-full resize-none bg-transparent px-1.5 py-1 text-sm leading-relaxed text-moonstone placeholder:text-moonstone-subtle focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
          />

          <div className="mt-2 flex items-center justify-between gap-3 border-t border-hairline/70 pt-2">
            <div className="flex items-center gap-3 text-[11px] text-moonstone-subtle">
              <span className="hidden sm:inline">
                Enter to send · Shift + Enter for new line
              </span>
              <span
                className={cn(
                  'tabular-nums',
                  trimmedLength > MAX_COMPANION_MESSAGE_LENGTH - 40
                    ? 'text-copper'
                    : 'text-moonstone-subtle',
                )}
              >
                {trimmedLength}/{MAX_COMPANION_MESSAGE_LENGTH}
              </span>
            </div>

            {isStreaming ? (
              <button
                type="button"
                onClick={onStop}
                aria-label="Stop generating response"
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[4px] border border-hairline-ember bg-ember-deep/55 px-3.5 text-xs font-medium text-moonstone transition-colors hover:bg-ember-deep/85"
              >
                <HiOutlineStop className="h-3.5 w-3.5 text-copper" aria-hidden="true" />
                <span>Stop</span>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Send message"
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[4px] border border-verdant-muted bg-verdant px-4 text-xs font-medium text-moonstone transition-colors hover:bg-verdant-muted/85 disabled:cursor-not-allowed disabled:opacity-45"
              >
                <HiOutlinePaperAirplane className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Send</span>
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  )
}
