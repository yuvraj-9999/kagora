import { useState } from 'react'
import { Link, useParams } from 'react-router'
import {
  HiOutlineArrowPath,
  HiOutlineCheckCircle,
  HiOutlineShieldCheck,
} from 'react-icons/hi2'
import { Button, LinkButton } from '@/components/ui/Button'
import { verifyEmailRequest } from '@/features/auth/api/auth.api'
import { AuthAlertBanner } from '@/features/auth/components/AuthFields'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { ResendVerificationPanel } from '@/features/auth/components/ResendVerificationPanel'
import { parseAuthApiError } from '@/features/auth/utils/validation'
import { notify } from '@/lib/notifications'

type VerifyState =
  | 'ready'
  | 'verifying'
  | 'success'
  | 'already-verified'
  | 'invalid'
  | 'error'

function VerifyEmailContent({ token }: { token: string }) {
  const [state, setState] = useState<VerifyState>(() =>
    token ? 'ready' : 'invalid',
  )
  const [statusMessage, setStatusMessage] = useState<string>(() =>
    token
      ? ''
      : 'This verification link is incomplete or missing a verification token.',
  )
  const [showResendOnReady, setShowResendOnReady] = useState(false)

  const handleVerify = async () => {
    if (!token || state === 'verifying') return

    setState('verifying')
    setStatusMessage('')

    try {
      const response = await verifyEmailRequest({ verificationToken: token })
      setState('success')
      setStatusMessage(
        response.message || 'Your email address has been verified. You may now sign in.',
      )
      notify.success('Email verified. You can sign in now.')
    } catch (error) {
      const parsed = parseAuthApiError(
        error,
        'Unable to verify your email right now. Please try again.',
      )

      if (parsed.status === 409) {
        setState('already-verified')
        setStatusMessage('This email address is already verified. You can sign in directly.')
      } else if (parsed.status === 400) {
        setState('invalid')
        setStatusMessage(
          'This verification link is invalid or has expired. Request a new link below.',
        )
      } else {
        setState('error')
        setStatusMessage(parsed.message)
      }
    }
  }

  return (
    <AuthShell
      eyebrow="Email Verification"
      title="Confirm your email address."
      description="Complete verification to activate your Kagora account and sign in."
    >
      {state === 'success' || state === 'already-verified' ? (
        <div className="space-y-6">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-hairline-verdant bg-verdant-deep/60 text-verdant-soft">
              <HiOutlineCheckCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-medium tracking-[0.14em] text-verdant-soft uppercase">
                {state === 'already-verified' ? 'Already Verified' : 'Verified'}
              </p>
              <h2 className="mt-1 font-display text-3xl text-moonstone">
                {state === 'already-verified'
                  ? 'Account ready for sign-in'
                  : 'Your email is confirmed'}
              </h2>
            </div>
          </div>

          <AuthAlertBanner tone="success" message={statusMessage} />

          <div className="flex flex-wrap items-center gap-3">
            <LinkButton to="/login" variant="primary" size="md">
              Continue to Sign in
            </LinkButton>
            <LinkButton to="/" variant="ghost" size="md">
              Return to Discover
            </LinkButton>
          </div>
        </div>
      ) : null}

      {state === 'ready' || state === 'verifying' ? (
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-3xl text-moonstone">Verify your email</h2>
            <p className="mt-2 text-sm leading-relaxed text-moonstone-muted">
              Confirm your verification link below to activate your account.
            </p>
          </div>

          <Button
            type="button"
            variant="primary"
            size="lg"
            disabled={state === 'verifying'}
            onClick={() => {
              void handleVerify()
            }}
            className="w-full"
          >
            <HiOutlineShieldCheck className="h-4.5 w-4.5" aria-hidden="true" />
            <span>{state === 'verifying' ? 'Verifying email...' : 'Verify email'}</span>
          </Button>

          <div className="border-t border-hairline pt-4">
            <button
              type="button"
              onClick={() => setShowResendOnReady((prev) => !prev)}
              className="cursor-pointer text-xs font-medium text-moonstone-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-verdant-soft"
            >
              {showResendOnReady ? 'Hide resend verification' : 'Need a new verification link?'}
            </button>

            {showResendOnReady ? (
              <div className="mt-4">
                <ResendVerificationPanel idPrefix="verify-ready-resend" />
              </div>
            ) : null}
          </div>
        </div>
      ) : null}

      {state === 'invalid' ? (
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-3xl text-moonstone">
              Verification link unavailable
            </h2>
          </div>

          <AuthAlertBanner tone="error" message={statusMessage} />

          <ResendVerificationPanel idPrefix="verify-invalid-resend" />

          <p className="border-t border-hairline pt-5 text-center text-sm text-moonstone-muted">
            Already verified?{' '}
            <Link
              to="/login"
              className="font-medium text-moonstone underline decoration-hairline-strong underline-offset-4 transition-colors hover:text-verdant-soft"
            >
              Sign in.
            </Link>
          </p>
        </div>
      ) : null}

      {state === 'error' ? (
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-3xl text-moonstone">
              Verification interrupted
            </h2>
          </div>

          <AuthAlertBanner
            tone="error"
            message={statusMessage}
            action={
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => {
                  void handleVerify()
                }}
              >
                <HiOutlineArrowPath className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Retry verification</span>
              </Button>
            }
          />

          <ResendVerificationPanel idPrefix="verify-error-resend" />
        </div>
      ) : null}
    </AuthShell>
  )
}

export function VerifyEmailPage() {
  const { token } = useParams<{ token: string }>()
  const trimmedToken = token?.trim() ?? ''

  return <VerifyEmailContent key={trimmedToken} token={trimmedToken} />
}
