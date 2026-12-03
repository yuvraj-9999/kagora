import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import {
  HiOutlineCheckCircle,
  HiOutlineEnvelope,
  HiOutlineUser,
} from 'react-icons/hi2'
import { Button, LinkButton } from '@/components/ui/Button'
import { registerRequest } from '@/features/auth/api/auth.api'
import {
  AuthAlertBanner,
  AuthPasswordField,
  AuthTextField,
} from '@/features/auth/components/AuthFields'
import { AuthShell } from '@/features/auth/components/AuthShell'
import { ResendVerificationPanel } from '@/features/auth/components/ResendVerificationPanel'
import {
  parseAuthApiError,
  validateConfirmPassword,
  validateEmail,
  validateName,
  validatePassword,
} from '@/features/auth/utils/validation'
import { notify } from '@/lib/notifications'

interface RegisterFieldErrors {
  name?: string | null
  email?: string | null
  password?: string | null
  confirmPassword?: string | null
}

export function RegisterPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [isConflictError, setIsConflictError] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null)
  const [showResend, setShowResend] = useState(false)

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (isSubmitting) return

    const nextErrors: RegisterFieldErrors = {
      name: validateName(name),
      email: validateEmail(email),
      password: validatePassword(password, { minLength: 8 }),
      confirmPassword: validateConfirmPassword(password, confirmPassword),
    }

    if (
      nextErrors.name ||
      nextErrors.email ||
      nextErrors.password ||
      nextErrors.confirmPassword
    ) {
      setFieldErrors(nextErrors)
      return
    }

    setFieldErrors({})
    setFormError(null)
    setIsConflictError(false)
    setIsSubmitting(true)

    const normalizedName = name.trim()
    const normalizedEmail = email.trim().toLowerCase()

    try {
      await registerRequest({
        name: normalizedName,
        email: normalizedEmail,
        password,
      })

      setRegisteredEmail(normalizedEmail)
      setPassword('')
      setConfirmPassword('')
      notify.success('Account created. Please check your inbox to verify your email.')
    } catch (error) {
      const parsed = parseAuthApiError(
        error,
        'Unable to create your account right now. Please try again.',
      )

      if (
        parsed.fieldErrors.name ||
        parsed.fieldErrors.email ||
        parsed.fieldErrors.password
      ) {
        setFieldErrors({
          name: parsed.fieldErrors.name ?? null,
          email: parsed.fieldErrors.email ?? null,
          password: parsed.fieldErrors.password ?? null,
        })
      } else {
        setIsConflictError(parsed.status === 409)
        setFormError(
          parsed.status === 409
            ? 'An account with this email already exists. Try signing in instead.'
            : parsed.message,
        )
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthShell
      eyebrow="New Account"
      title="Your personal cinema begins here."
      description="Discover films, build your own collection, and find your next favourite story."
    >
      {registeredEmail ? (
        <div className="space-y-6">
          <div className="flex items-start gap-3.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[4px] border border-hairline-verdant bg-verdant-deep/60 text-verdant-soft">
              <HiOutlineCheckCircle className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-medium tracking-[0.14em] text-verdant-soft uppercase">
                Verification Required
              </p>
              <h2 className="mt-1 font-display text-3xl text-moonstone">
                Check your inbox
              </h2>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-moonstone-secondary">
            We sent a verification link to{' '}
            <span className="font-medium break-all text-moonstone">{registeredEmail}</span>.
            Verify your email address before signing in.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <LinkButton to="/login" variant="primary" size="md">
              Go to Sign in
            </LinkButton>
            <Button
              type="button"
              variant="ghost"
              size="md"
              onClick={() => setShowResend((prev) => !prev)}
            >
              {showResend ? 'Hide resend form' : "Didn't receive the email?"}
            </Button>
          </div>

          {showResend ? (
            <ResendVerificationPanel
              initialEmail={registeredEmail}
              idPrefix="register-resend"
            />
          ) : null}
        </div>
      ) : (
        <div>
          <h2 className="font-display text-3xl text-moonstone">Create your account</h2>

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
            {formError ? (
              <AuthAlertBanner
                tone="error"
                message={formError}
                action={
                  isConflictError ? (
                    <Link
                      to="/login"
                      className="text-xs font-medium text-moonstone underline decoration-hairline-strong underline-offset-4 hover:text-verdant-soft"
                    >
                      Go to Sign in
                    </Link>
                  ) : null
                }
              />
            ) : null}

            <AuthTextField
              id="register-name"
              label="Full name"
              type="text"
              name="name"
              autoComplete="name"
              placeholder="Your name"
              value={name}
              disabled={isSubmitting}
              error={fieldErrors.name}
              leadingIcon={<HiOutlineUser className="h-4 w-4" />}
              onChange={(event) => {
                setName(event.target.value)
                if (fieldErrors.name) {
                  setFieldErrors((prev) => ({ ...prev, name: null }))
                }
                if (formError) setFormError(null)
              }}
            />

            <AuthTextField
              id="register-email"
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
                  setIsConflictError(false)
                }
              }}
            />

            <AuthPasswordField
              id="register-password"
              label="Password"
              name="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              value={password}
              disabled={isSubmitting}
              hint="Minimum 8 characters."
              error={fieldErrors.password}
              onChange={(event) => {
                setPassword(event.target.value)
                if (fieldErrors.password) {
                  setFieldErrors((prev) => ({ ...prev, password: null }))
                }
                if (formError) setFormError(null)
              }}
            />

            <AuthPasswordField
              id="register-confirm-password"
              label="Confirm password"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Re-enter your password"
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
              {isSubmitting ? 'Creating account...' : 'Create account'}
            </Button>
          </form>

          <p className="mt-6 border-t border-hairline pt-5 text-center text-sm text-moonstone-muted">
            Already a member?{' '}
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
