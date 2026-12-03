import { useState, type FormEvent } from 'react'
import { HiOutlineEnvelope, HiOutlinePaperAirplane } from 'react-icons/hi2'
import { Button } from '@/components/ui/Button'
import { resendVerificationRequest } from '@/features/auth/api/auth.api'
import { AuthAlertBanner, AuthTextField } from '@/features/auth/components/AuthFields'
import { parseAuthApiError, validateEmail } from '@/features/auth/utils/validation'

interface ResendVerificationPanelProps {
  initialEmail?: string
  idPrefix?: string
  title?: string
  description?: string
}

const GENERIC_RESEND_SUCCESS =
  'If an unverified account exists with this email, a verification link has been sent.'

export function ResendVerificationPanel({
  initialEmail = '',
  idPrefix = 'resend-verification',
  title = 'Resend verification email',
  description = 'Enter your email address and we will send a fresh verification link if your account is still awaiting confirmation.',
}: ResendVerificationPanelProps) {
  const [email, setEmail] = useState(initialEmail)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)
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
    setSuccessMessage(null)
    setIsSubmitting(true)

    try {
      const response = await resendVerificationRequest({
        email: email.trim().toLowerCase(),
      })
      setSuccessMessage(response.message || GENERIC_RESEND_SUCCESS)
    } catch (error) {
      const parsed = parseAuthApiError(
        error,
        'Unable to send the verification email right now. Please try again in a moment.',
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
    <div className="rounded-[4px] border border-hairline bg-nocturne/70 p-5">
      <h2 className="font-display text-2xl text-moonstone">{title}</h2>
      <p className="mt-1.5 text-sm leading-relaxed text-moonstone-muted">{description}</p>

      <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
        {formError ? <AuthAlertBanner tone="error" message={formError} /> : null}
        {successMessage ? (
          <AuthAlertBanner tone="success" message={successMessage} />
        ) : null}

        <AuthTextField
          id={`${idPrefix}-email`}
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
          variant="secondary"
          size="sm"
          disabled={isSubmitting}
          className="w-full sm:w-auto"
        >
          <HiOutlinePaperAirplane className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isSubmitting ? 'Sending link...' : 'Send verification link'}</span>
        </Button>
      </form>
    </div>
  )
}
