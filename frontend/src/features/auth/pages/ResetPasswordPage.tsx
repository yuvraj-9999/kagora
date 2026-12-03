import { useState, type FormEvent } from 'react'
import { useParams } from 'react-router'
import { HiOutlineCheckCircle } from 'react-icons/hi2'
import { Button, LinkButton } from '@/components/ui/Button'
import { resetPasswordRequest } from '@/features/auth/api/auth.api'
import { AuthAlertBanner, AuthPasswordField } from '@/features/auth/components/AuthFields'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { clearLocalAuthSession } from '@/features/auth/services/session'
import {
  parseAuthApiError,
  validateConfirmPassword,
  validatePassword,
} from '@/features/auth/utils/validation'
import { notify } from '@/lib/notifications'

interface ResetFieldErrors {
  newPassword?: string | null
  confirmPassword?: string | null
}

function ResetPasswordContent({ token }: { token: string }) {
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<ResetFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [tokenInvalid, setTokenInvalid] = useState(!token)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isSuccess, setIsSuccess] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting || !token) return

    const nextErrors: ResetFieldErrors = {
      newPassword: validatePassword(newPassword, { minLength: 8 }),
      confirmPassword: validateConfirmPassword(newPassword, confirmPassword),
    }

    if (nextErrors.newPassword || nextErrors.confirmPassword) {
      setFieldErrors(nextErrors)
      return
    }

    setFieldErrors({})
    setFormError(null)
    setIsSubmitting(true)

    try {
      await resetPasswordRequest({
        resetToken: token,
        newPassword,
      })

      await clearLocalAuthSession()

      setNewPassword('')
      setConfirmPassword('')
      setIsSuccess(true)
      notify.success('Password updated. Please sign in with your new password.')
    } catch (error) {
      const parsed = parseAuthApiError(
        error,
        'Unable to reset your password right now. Please try again.',
      )

      if (parsed.fieldErrors.newPassword) {
        setFieldErrors({ newPassword: parsed.fieldErrors.newPassword })
      } else if (parsed.status === 400) {
        setTokenInvalid(true)
        setFormError(
          'This password reset link is invalid or has expired. Request a new one below.',
        )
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
      title="Set a new password."
      description="Choose a new password for your account, then sign back in to continue."
    >
      {isSuccess ? (
        <div className="space-y-6">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-hairline-verdant bg-verdant-deep/60 text-verdant-soft">
              <HiOutlineCheckCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-medium tracking-[0.14em] text-verdant-soft uppercase">
                Password Updated
              </p>
              <h2 className="mt-1 font-display text-3xl text-moonstone">
                Your password has changed
              </h2>
            </div>
          </div>

          <AuthAlertBanner
            tone="success"
            message="Your password was updated and existing sessions were closed. Sign in with your new password to continue."
          />

          <div className="flex flex-wrap items-center gap-3">
            <LinkButton to="/login" variant="primary" size="md">
              Continue to Sign in
            </LinkButton>
            <LinkButton to="/" variant="ghost" size="md">
              Return to Discover
            </LinkButton>
          </div>
        </div>
      ) : tokenInvalid ? (
        <div className="space-y-6">
          <div>
            <h2 className="font-display text-3xl text-moonstone">
              Reset link unavailable
            </h2>
          </div>

          <AuthAlertBanner
            tone="error"
            message={
              formError ??
              'This password reset link is incomplete, invalid, or has expired.'
            }
          />

          <div className="flex flex-wrap items-center gap-3">
            <LinkButton to="/forgot-password" variant="primary" size="md">
              Request a new reset link
            </LinkButton>
            <LinkButton to="/login" variant="secondary" size="md">
              Back to Sign in
            </LinkButton>
          </div>
        </div>
      ) : (
        <div>
          <h2 className="font-display text-3xl text-moonstone">Choose a new password</h2>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            {formError ? <AuthAlertBanner tone="error" message={formError} /> : null}

            <AuthPasswordField
              id="reset-new-password"
              label="New password"
              name="newPassword"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={newPassword}
              disabled={isSubmitting}
              hint="Minimum 8 characters."
              error={fieldErrors.newPassword}
              onChange={(event) => {
                setNewPassword(event.target.value)
                if (fieldErrors.newPassword) {
                  setFieldErrors((prev) => ({ ...prev, newPassword: null }))
                }
                if (formError) setFormError(null)
              }}
            />

            <AuthPasswordField
              id="reset-confirm-password"
              label="Confirm new password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Re-enter your new password"
              value={confirmPassword}
              disabled={isSubmitting}
              error={fieldErrors.confirmPassword}
              onChange={(event) => {
                setConfirmPassword(event.target.value)
                if (fieldErrors.confirmPassword) {
                  setFieldErrors((prev) => ({ ...prev, confirmPassword: null }))
                }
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
              {isSubmitting ? 'Updating password...' : 'Update password'}
            </Button>
          </form>
        </div>
      )}
    </AuthShell>
  )
}

export function ResetPasswordPage() {
  const { token } = useParams<{ token: string }>()
  const trimmedToken = token?.trim() ?? ''

  return <ResetPasswordContent key={trimmedToken} token={trimmedToken} />
}
