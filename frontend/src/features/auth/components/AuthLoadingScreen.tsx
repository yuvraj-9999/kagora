import { LinkButton } from '@/components/ui/Button'
import { StateFeedback } from '@/components/ui/StateFeedback'
import { restoreSession } from '@/features/auth/services/session'

export function AuthLoadingScreen() {
  return (
    <section
      aria-label="Restoring session"
      className="nocturne-atmosphere flex min-h-[60vh] items-center justify-center px-5 py-20 sm:px-8"
    >
      <div
        role="status"
        aria-live="polite"
        className="flex flex-col items-center text-center"
      >
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="h-2 w-2 rounded-full bg-verdant-soft animate-pulse motion-reduce:animate-none"
          />
          <p className="text-[11px] font-medium tracking-[0.16em] text-verdant-soft uppercase">
            Session Check
          </p>
        </div>
        <p className="mt-3 font-display text-2xl text-moonstone sm:text-3xl">
          Restoring your private archive
        </p>
        <p className="mt-2 max-w-sm text-sm text-moonstone-muted">
          Verifying credentials without interrupting your browsing.
        </p>
      </div>
    </section>
  )
}

export function SessionUnavailableScreen() {
  return (
    <section className="nocturne-atmosphere px-5 py-20 sm:px-8 sm:py-24 lg:px-12">
      <div className="mx-auto max-w-3xl">
        <StateFeedback
          tone="error"
          eyebrow="Session Unavailable"
          title="Unable to verify your session"
          description="Kagora could not reach the authentication service. Your session may still be active—retry without signing in again."
          retryLabel="Retry session"
          onRetry={() => {
            void restoreSession({ force: true })
          }}
          action={
            <LinkButton to="/" variant="ghost" size="sm">
              Return to Discover
            </LinkButton>
          }
        />
      </div>
    </section>
  )
}
