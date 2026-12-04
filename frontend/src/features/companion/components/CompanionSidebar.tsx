import { useEffect, useRef, useState } from 'react'
import {
  HiOutlineChatBubbleLeftRight,
  HiOutlinePlus,
  HiOutlineTrash,
  HiOutlineXMark,
} from 'react-icons/hi2'
import { KagoraLogo } from '@/components/cinematic/KagoraLogo'
import { StateFeedback } from '@/components/ui/StateFeedback'
import type { CompanionConversation } from '@/features/companion/types/companion.types'
import { cn } from '@/lib/cn'

interface CompanionSidebarProps {
  conversations: CompanionConversation[]
  activeConversationId: string | null
  isLoading: boolean
  isError: boolean
  pendingDeleteId: string | null
  mobileOpen: boolean
  onCloseMobile: () => void
  onRetryList: () => void
  onSelectConversation: (conversationId: string) => void
  onNewConversation: () => void
  onDeleteConversation: (conversationId: string) => void
}

function formatConversationDate(rawDate?: string): string | null {
  if (!rawDate) return null
  const parsed = Date.parse(rawDate)
  if (Number.isNaN(parsed)) return null

  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
  }).format(new Date(parsed))
}

function SidebarContent({
  conversations,
  activeConversationId,
  isLoading,
  isError,
  pendingDeleteId,
  onRetryList,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
  onCloseMobile,
  isMobileDrawer,
  closeButtonRef,
}: Omit<CompanionSidebarProps, 'mobileOpen'> & {
  isMobileDrawer?: boolean
  closeButtonRef?: React.RefObject<HTMLButtonElement | null>
}) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  return (
    <div className="flex h-full flex-col bg-nocturne-surface/65">
      <div className="flex items-center justify-between border-b border-hairline px-4 py-4">
        <div className="flex items-center gap-2.5">
          <KagoraLogo size="sm" showWordmark={false} />
          <div>
            <p className="text-[11px] font-medium tracking-[0.14em] text-verdant-soft uppercase">
              Sensei
            </p>
            <p className="text-xs text-moonstone-muted">
              Your personal guide to cinema.
            </p>
          </div>
        </div>

        {isMobileDrawer ? (
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onCloseMobile}
            aria-label="Close conversation history"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[4px] border border-hairline text-moonstone-muted transition-colors hover:border-hairline-strong hover:text-moonstone"
          >
            <HiOutlineXMark className="h-4 w-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <div className="border-b border-hairline p-3.5">
        <button
          type="button"
          onClick={() => {
            setConfirmDeleteId(null)
            onNewConversation()
            if (isMobileDrawer) onCloseMobile()
          }}
          className="inline-flex min-h-[42px] w-full cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-verdant-muted bg-verdant px-3.5 text-xs font-medium tracking-[0.02em] text-moonstone transition-colors duration-200 hover:bg-verdant-muted/85"
        >
          <HiOutlinePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>New Conversation</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 py-3">
        <p className="px-2 pb-2 text-[10px] font-medium tracking-[0.14em] text-moonstone-subtle uppercase">
          Saved Dialogues
        </p>

        {isLoading ? (
          <div aria-label="Loading conversations" className="space-y-2 px-1">
            {Array.from({ length: 5 }, (_, idx) => (
              <div
                key={idx}
                className="h-12 animate-pulse rounded-[4px] border border-hairline/60 bg-nocturne-surface"
              />
            ))}
          </div>
        ) : isError ? (
          <div className="px-1">
            <StateFeedback
              tone="error"
              title="History unavailable"
              description="Saved dialogues could not be loaded right now."
              onRetry={onRetryList}
              className="flex-col items-start px-3.5 py-4 sm:flex-col sm:items-start"
            />
          </div>
        ) : conversations.length === 0 ? (
          <div className="rounded-[4px] border border-hairline/70 bg-nocturne/35 px-3.5 py-4 text-xs leading-relaxed text-moonstone-muted">
            Your saved dialogues will appear here once you begin a conversation.
          </div>
        ) : (
          <ul className="space-y-1">
            {conversations.map((conv) => {
              const isActive = conv._id === activeConversationId
              const isConfirming = confirmDeleteId === conv._id
              const isDeleting = pendingDeleteId === conv._id
              const dateLabel = formatConversationDate(conv.updatedAt ?? conv.createdAt)
              const displayTitle = conv.title.trim() || 'Untitled dialogue'

              return (
                <li key={conv._id}>
                  <div
                    className={cn(
                      'group rounded-[4px] border transition-colors duration-150',
                      isActive
                        ? 'border-hairline-verdant bg-nocturne-elevated/90'
                        : 'border-transparent hover:border-hairline hover:bg-nocturne-surface/80',
                    )}
                  >
                    <div className="flex items-start gap-1.5 p-2">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null)
                          onSelectConversation(conv._id)
                          if (isMobileDrawer) onCloseMobile()
                        }}
                        aria-current={isActive ? 'page' : undefined}
                        className="min-w-0 flex-1 cursor-pointer text-left focus-visible:outline-none"
                      >
                        <div className="flex items-center gap-2">
                          <HiOutlineChatBubbleLeftRight
                            className={cn(
                              'h-3.5 w-3.5 shrink-0',
                              isActive ? 'text-verdant-soft' : 'text-moonstone-subtle',
                            )}
                            aria-hidden="true"
                          />
                          <span
                            className={cn(
                              'line-clamp-1 text-xs font-medium',
                              isActive
                                ? 'text-moonstone'
                                : 'text-moonstone-secondary group-hover:text-moonstone',
                            )}
                          >
                            {displayTitle}
                          </span>
                        </div>
                        {dateLabel ? (
                          <p className="mt-1 pl-5.5 text-[11px] text-moonstone-subtle">
                            {dateLabel}
                          </p>
                        ) : null}
                      </button>

                      <button
                        type="button"
                        disabled={isDeleting}
                        aria-label={`Delete conversation ${displayTitle}`}
                        onClick={() =>
                          setConfirmDeleteId((prev) =>
                            prev === conv._id ? null : conv._id,
                          )
                        }
                        className="inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-[3px] text-moonstone-subtle transition-colors hover:bg-ember-deep/55 hover:text-copper disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <HiOutlineTrash className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    {isConfirming ? (
                      <div className="flex items-center justify-between gap-2 border-t border-hairline/70 px-2.5 py-2 text-[11px]">
                        <span className="text-moonstone-muted">Delete dialogue?</span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmDeleteId(null)}
                            className="cursor-pointer rounded-[3px] border border-hairline px-2 py-1 text-moonstone-muted hover:text-moonstone"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => {
                              setConfirmDeleteId(null)
                              onDeleteConversation(conv._id)
                            }}
                            className="cursor-pointer rounded-[3px] border border-hairline-ember bg-ember-deep/75 px-2 py-1 font-medium text-moonstone hover:bg-ember disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            {isDeleting ? 'Deleting...' : 'Confirm'}
                          </button>
                        </div>
                      </div>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </div>
  )
}

export function CompanionSidebar(props: CompanionSidebarProps) {
  const { mobileOpen, onCloseMobile } = props
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)
  const previousFocusRef = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!mobileOpen) return

    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null
    const focusTimer = window.setTimeout(() => {
      closeButtonRef.current?.focus()
    }, 0)

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseMobile()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.clearTimeout(focusTimer)
      window.removeEventListener('keydown', handleKeyDown)
      previousFocusRef.current?.focus()
    }
  }, [mobileOpen, onCloseMobile])

  return (
    <>
      <aside
        aria-label="Conversation archive"
        className="hidden h-full min-h-0 w-72 shrink-0 overflow-hidden border-r border-hairline lg:flex lg:flex-col xl:w-80"
      >
        <SidebarContent {...props} />
      </aside>

      {props.mobileOpen ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Conversation history"
          className="fixed inset-0 z-50 flex lg:hidden"
        >
          <div
            className="fixed inset-0 bg-nocturne/80 backdrop-blur-xs"
            onClick={props.onCloseMobile}
          />
          <aside className="relative z-10 h-full w-80 max-w-[85vw] border-r border-hairline-strong bg-nocturne shadow-2xl">
            <SidebarContent
              {...props}
              isMobileDrawer
              closeButtonRef={closeButtonRef}
            />
          </aside>
        </div>
      ) : null}
    </>
  )
}
