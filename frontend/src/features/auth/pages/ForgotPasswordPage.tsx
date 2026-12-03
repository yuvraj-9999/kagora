import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { HiOutlineCheckCircle, HiOutlineEnvelope } from 'react-icons/hi2'
import { Button, LinkButton } from '@/components/ui/Button'
import { forgotPasswordRequest } from '@/features/auth/api/auth.api'
import { AuthAlertBanner, AuthTextField } from '@/features/auth/components/AuthFields'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { parseAuthApiError, validateEmail } from '@/features/auth/utils/validation'

const GENERIC_FORGOT_MESSAGE =
  'If an account exists with this email, a password reset link has been sent.'

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('')
  const [emailError, setEmailError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [confirmationMessage, setConfirmationMessage] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    const validationError = validateEmail(email)
    if (validationError) {
      setEmailError(validationError)
      return
    }

    setEmailError(null)
    setFormError(null)
    setIsSubmitting(true)

    try {
      const response = await forgotPasswordRequest({
        email: email.trim().toLowerCase(),
      })
      setConfirmationMessage(response.message || GENERIC_FORGOT_MESSAGE)
    } catch (error) {
      const parsed = parseAuthApiError(
        error,
        'Unable to process your password reset request right now. Please try again.',
      )
      if (parsed.fieldErrors.email) {
        setEmailError(parsed.fieldErrors.email)
      } else {
        setFormError(parsed.message)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell
      eyebrow="Account Recovery"
      title="Recover your access."
      description="Enter your email address to receive instructions for resetting your password."
    >
      {confirmationMessage ? (
        <div className="space-y-6">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-hairline-verdant bg-verdant-deep/60 text-verdant-soft">
              <HiOutlineCheckCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-medium tracking-[0.14em] text-verdant-soft uppercase">
                Request Received
              </p>
              <h2 className="mt-1 font-display text-3xl text-moonstone">
                Check your email
              </h2>
            </div>
          </div>

          <AuthAlertBanner tone="success" message={confirmationMessage} />

          <p className="text-sm leading-relaxed text-moonstone-muted">
            Check the inbox for{' '}
            <span className="font-medium break-all text-moonstone-secondary">
              {email.trim().toLowerCase()}
            </span>
            . Reset links expire after 15 minutes.
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <LinkButton to="/login" variant="primary" size="md">
              Back to Sign in
            </LinkButton>
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => {
                setConfirmationMessage(null)
                setFormError(null)
              }}
            >
              Try a different email
            </Button>
          </div>
        </div>
      ) : (
        <div>
          <h2 className="font-display text-3xl text-moonstone">Forgot password</h2>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            {formError ? <AuthAlertBanner tone="error" message={formError} /> : null}

            <AuthTextField
              id="forgot-email"
              label="Email address"
              type="email"
              name="email"
              autoComplete="email"
              placeholder="you@example.com"
              value={email}
              disabled={isSubmitting}
              error={emailError}
              leadingIcon={<HiOutlineEnvelope className="h-4 w-4" />}
              onChange={(event) => {
                setEmail(event.target.value)
                if (emailError) setEmailError(null)
                if (formError) setFormError(null)
              }}
            />

            <Button
              type="submit"
              variant="primary"
              size="lg"
              disabled={isSubmitting}
              className="w-full"
            >
              {isSubmitting ? 'Sending instructions...' : 'Send reset link'}
            </Button>
          </form>

          <p className="mt-6 border-t border-hairline pt-5 text-center text-sm text-moonstone-muted">
            Remembered your password?{' '}
            <Link
              to="/login"
              className="font-medium text-moonstone underline decoration-hairline-strong underline-offset-4 transition-colors hover:text-verdant-soft"
            >
              Sign in.
            </Link>
          </p>
        </div>
      )}
    </AuthShell>
  )
}
