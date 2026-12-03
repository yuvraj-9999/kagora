import axios from 'axios'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function validateName(rawName: string): string | null {
  const trimmed = rawName.trim()
  if (trimmed.length < 2) {
    return 'Name must be at least 2 characters.'
  }
  return null
}

export function validateEmail(rawEmail: string): string | null {
  const normalized = rawEmail.trim().toLowerCase()
  if (!normalized) {
    return 'Email address is required.'
  }
  if (!EMAIL_PATTERN.test(normalized)) {
    return 'Please enter a valid email address.'
  }
  return null
}

export function validatePassword(
  password: string,
  options?: { minLength?: number; requiredMessage?: string },
): string | null {
  const minLength = options?.minLength ?? 8
  if (!password) {
    return options?.requiredMessage ?? 'Password is required.'
  }
  if (password.length < minLength) {
    return `Password must be at least ${minLength} characters.`
  }
  return null
}

export function validateConfirmPassword(
  password: string,
  confirmPassword: string,
): string | null {
  if (!confirmPassword) {
    return 'Please confirm your password.'
  }
  if (password !== confirmPassword) {
    return 'Passwords do not match.'
  }
  return null
}

interface BackendErrorPayload {
  success?: unknown
  message?: unknown
  errors?: {
    fieldErrors?: Record<string, unknown>
    formErrors?: unknown
  }
}

export interface ParsedAuthError {
  status: number | null
  message: string
  fieldErrors: Record<string, string>
  isNetworkOrServerError: boolean
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function sanitizeBackendMessage(raw: unknown): string | null {
  if (typeof raw !== 'string') return null
  const firstLine = raw.split(/\r?\n/)[0]?.trim() ?? ''
  if (!firstLine || firstLine.includes('<') || firstLine.length > 180) {
    return null
  }
  return firstLine
}

export function parseAuthApiError(
  error: unknown,
  fallbackMessage: string,
): ParsedAuthError {
  if (!axios.isAxiosError(error)) {
    return {
      status: null,
      message: fallbackMessage,
      fieldErrors: {},
      isNetworkOrServerError: true,
    }
  }

  const status = error.response?.status ?? null
  const isNetworkOrServerError = status === null || status >= 500
  const payload = isRecord(error.response?.data)
    ? (error.response.data as BackendErrorPayload)
    : undefined

  const fieldErrors: Record<string, string> = {}
  const rawFieldErrors = payload?.errors?.fieldErrors
  if (isRecord(rawFieldErrors)) {
    for (const [field, messages] of Object.entries(rawFieldErrors)) {
      if (Array.isArray(messages)) {
        const safeFieldError = sanitizeBackendMessage(messages[0])
        if (safeFieldError) {
          fieldErrors[field] = safeFieldError
        }
      }
    }
  }

  const rawMessage =
    payload?.success === false ? sanitizeBackendMessage(payload?.message) : null

  if (isNetworkOrServerError) {
    return {
      status,
      message:
        status === 502 || status === 503
          ? rawMessage ?? fallbackMessage
          : fallbackMessage,
      fieldErrors: {},
      isNetworkOrServerError: true,
    }
  }

  return {
    status,
    message: rawMessage ?? fallbackMessage,
    fieldErrors,
    isNetworkOrServerError: false,
  }
}
