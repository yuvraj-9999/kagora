import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { HiOutlineEnvelope } from 'react-icons/hi2'
import { Button } from '@/components/ui/Button'
import { loginRequest } from '@/features/auth/api/auth.api'
import {
  AuthAlertBanner,
  AuthPasswordField,
  AuthTextField,
} from '@/features/auth/components/AuthFields'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { ResendVerificationPanel } from '@/features/auth/components/ResendVerificationPanel'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  extractValidPendingAction,
  resolveSafeRedirectTarget,
} from '@/features/auth/utils/redirect'
import {
  parseAuthApiError,
  validateEmail,
  validatePassword,
} from '@/features/auth/utils/validation'
import { notify } from '@/lib/notifications'
import { clearPrivateQueries } from '@/lib/queryCleanup'

interface LoginFieldErrors {
  email?: string | null
  password?: string | null
}

export function LoginPage() {
  const location = useLocation()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [needsVerification, setNeedsVerification] = useState(false)
  const [showResendPanel, setShowResendPanel] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    const nextErrors: LoginFieldErrors = {
      email: validateEmail(email),
      password: validatePassword(password, {
        minLength: 1,
        requiredMessage: 'Password is required.',
      }),
    }

    if (nextErrors.email || nextErrors.password) {
      setFieldErrors(nextErrors)
      return
    }

    setFieldErrors({})
    setFormError(null)
    setNeedsVerification(false)
    setIsSubmitting(true)

    const normalizedEmail = email.trim().toLowerCase()

    try {
      const response = await loginRequest({
        email: normalizedEmail,
        password,
      })

      const authenticatedUser = response.data?.user
      const accessToken = response.data?.accessToken
      if (!authenticatedUser || !accessToken) {
        throw new Error('Incomplete authentication response from server')
      }

      const previousUserId = useAuthStore.getState().user?.id ?? null
      if (previousUserId && previousUserId !== authenticatedUser.id) {
        await clearPrivateQueries()
      }

      useAuthStore.getState().setSession(authenticatedUser, accessToken)
      notify.success(`Welcome back, ${authenticatedUser.name}.`)

      const destination = resolveSafeRedirectTarget(location.state)
      const pendingAction = extractValidPendingAction(location.state)
      navigate(destination, {
        replace: true,
        state: pendingAction ? { pendingAction } : undefined,
      })
    } catch (error) {
      const parsed = parseAuthApiError(
        error,
        'Unable to reach Kagora right now. Please try again.',
      )

      if (parsed.fieldErrors.email || parsed.fieldErrors.password) {
        setFieldErrors({
          email: parsed.fieldErrors.email ?? null,
          password: parsed.fieldErrors.password ?? null,
        })
      } else if (parsed.status === 403) {
        setNeedsVerification(true)
        setShowResendPanel(true)
        setFormError(
          'Your email address must be verified before you can sign in.',
        )
      } else if (parsed.status === 401) {
        setFormError('Invalid email or password.')
      } else {
        setFormError(parsed.message)
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  const normalizedEmailForResend = email.trim().toLowerCase()

  return (
    <AuthShell
      eyebrow="Member Access"
      title="Welcome back to your cinema."
      description="Return to your collection, revisit saved films, and continue your conversations with the Kagora Companion."
    >
      <div>
        <h2 className="font-display text-3xl text-moonstone">Sign in</h2>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
          {formError ? (
            <AuthAlertBanner
              tone={needsVerification ? 'warning' : 'error'}
              title={needsVerification ? 'Email verification required' : undefined}
              message={formError}
              action={
                needsVerification ? (
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setShowResendPanel((prev) => !prev)}
                  >
                    {showResendPanel ? 'Hide resend form' : 'Resend verification email'}
                  </Button>
                ) : null
              }
            />
          ) : null}

          <AuthTextField
            id="login-email"
            label="Email address"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            disabled={isSubmitting}
            error={fieldErrors.email}
            leadingIcon={<HiOutlineEnvelope className="h-4 w-4" />}
            onChange={(event) => {
              setEmail(event.target.value)
              if (fieldErrors.email) {
                setFieldErrors((prev) => ({ ...prev, email: null }))
              }
              if (formError) {
                setFormError(null)
                setNeedsVerification(false)
              }
            }}
          />

          <div>
            <AuthPasswordField
              id="login-password"
              label="Password"
              name="password"
              autoComplete="current-password"
              placeholder="Your password"
              value={password}
              disabled={isSubmitting}
              error={fieldErrors.password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: null }))
                }
                if (formError) {
                  setFormError(null)
                  setNeedsVerification(false)
                }
              }}
            />

            <div className="mt-2 flex justify-end">
              <Link
                to="/forgot-password"
                className="text-xs font-medium text-moonstone-muted underline decoration-hairline underline-offset-4 transition-colors hover:text-verdant-soft"
              >
                Forgot password?
              </Link>
            </div>
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={isSubmitting}
            className="w-full"
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
          </Button>
        </form>

        {needsVerification && showResendPanel ? (
          <div className="mt-6">
            <ResendVerificationPanel
              key={normalizedEmailForResend}
              initialEmail={normalizedEmailForResend}
              idPrefix="login-resend"
            />
          </div>
        ) : null}

        <p className="mt-6 border-t border-hairline pt-5 text-center text-sm text-moonstone-muted">
          New to Kagora?{' '}
          <Link
            to="/register"
            className="font-medium text-moonstone underline decoration-hairline-strong underline-offset-4 transition-colors hover:text-verdant-soft"
          >
            Create an account.
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}
