export const SENSEI_RATE_LIMIT_UI_MESSAGE =
  "Easy there! You've been asking Sensei quite a bit. Give it a moment, and we'll continue our conversation."

export type CompanionStreamErrorKind =
  | 'auth'
  | 'validation'
  | 'not_found'
  | 'rate_limit'
  | 'stream'
  | 'interrupted'
  | 'network'
  | 'server'

export class CompanionStreamError extends Error {
  status?: number
  kind: CompanionStreamErrorKind
  retryAfterSeconds?: number | null

  constructor(
    message: string,
    kind: CompanionStreamErrorKind,
    status?: number,
    retryAfterSeconds: number | null = null,
  ) {
    super(message)
    this.name = 'CompanionStreamError'
    this.kind = kind
    this.status = status
    this.retryAfterSeconds = retryAfterSeconds
  }
}

export interface SenseiRateLimitState {
  message: string
  retryAfterSeconds: number | null
  cooldownEndsAtMs: number | null
}

/**
 * Parses an HTTP Retry-After header (integer seconds or HTTP-date) into whole remaining seconds.
 * Returns null if missing, invalid, or non-positive so the UI never invents a fake countdown.
 */
export function parseRetryAfterSeconds(
  headerValue: string | null | undefined,
  nowMs = Date.now(),
): number | null {
  if (!headerValue) {
    return null
  }

  const trimmed = headerValue.trim()
  if (!trimmed) {
    return null
  }

  if (/^\d+$/.test(trimmed)) {
    const seconds = Number.parseInt(trimmed, 10)
    return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : null
  }

  const targetDateMs = Date.parse(trimmed)
  if (!Number.isFinite(targetDateMs)) {
    return null
  }

  const deltaSeconds = Math.ceil((targetDateMs - nowMs) / 1000)
  return deltaSeconds > 0 ? deltaSeconds : null
}

export async function parseCompanionErrorResponse(
  response: Response,
  nowMs = Date.now(),
): Promise<CompanionStreamError> {
  if (response.status === 429) {
    const retryAfterSeconds = parseRetryAfterSeconds(
      response.headers?.get?.('retry-after'),
      nowMs,
    )
    return new CompanionStreamError(
      SENSEI_RATE_LIMIT_UI_MESSAGE,
      'rate_limit',
      429,
      retryAfterSeconds,
    )
  }

  let serverMessage = ''
  try {
    const parsed = (await response.json()) as { message?: unknown }
    if (typeof parsed?.message === 'string') {
      serverMessage = parsed.message.trim()
    }
  } catch {
    // Non-JSON error body; fall back to clean HTTP status messaging.
  }

  if (response.status === 401 || response.status === 403) {
    return new CompanionStreamError(
      'Your session expired. Sign in again to continue.',
      'auth',
      response.status,
    )
  }

  if (response.status === 404) {
    return new CompanionStreamError(
      serverMessage || 'This conversation could not be found.',
      'not_found',
      404,
    )
  }

  if (response.status >= 400 && response.status < 500) {
    return new CompanionStreamError(
      serverMessage || 'Please check your message and try again.',
      'validation',
      response.status,
    )
  }

  return new CompanionStreamError(
    'Sensei could not generate a response right now. Please try again.',
    'server',
    response.status,
  )
}

export function createRateLimitState(
  error: Pick<CompanionStreamError, 'message' | 'retryAfterSeconds'>,
  nowMs = Date.now(),
): SenseiRateLimitState {
  const seconds =
    typeof error.retryAfterSeconds === 'number' &&
    Number.isFinite(error.retryAfterSeconds) &&
    error.retryAfterSeconds > 0
      ? Math.ceil(error.retryAfterSeconds)
      : null

  return {
    message: error.message || SENSEI_RATE_LIMIT_UI_MESSAGE,
    retryAfterSeconds: seconds,
    cooldownEndsAtMs: seconds !== null ? nowMs + seconds * 1000 : null,
  }
}

export function getRateLimitRemainingSeconds(
  state: SenseiRateLimitState | null,
  nowMs = Date.now(),
): number | null {
  if (!state || state.cooldownEndsAtMs === null) {
    return null
  }

  const remainingMs = state.cooldownEndsAtMs - nowMs
  if (remainingMs <= 0) {
    return 0
  }

  return Math.ceil(remainingMs / 1000)
}

export function isSenseiRateLimitCooldownActive(
  state: SenseiRateLimitState | null,
  nowMs = Date.now(),
): boolean {
  const remaining = getRateLimitRemainingSeconds(state, nowMs)
  return remaining !== null && remaining > 0
}

export interface StreamFailureResolution {
  kind: 'rate_limit' | 'error'
  restoredDraft: string
  clearActiveStream: boolean
  errorMessage?: string
  rateLimitState: SenseiRateLimitState | null
  liveAnnouncement: string
}

/**
 * Pure failure transition for Sensei chat submissions:
 * - On 429 rate-limit rejections: restores the rejected prompt to the composer draft,
 *   clears the pending active stream so the rejected prompt is not shown as processed,
 *   and sets a friendly notice (with a timed cooldown only when Retry-After is present).
 * - On other errors: preserves standard inline stream error handling.
 */
export function resolveCompanionStreamFailure({
  error,
  submittedPrompt,
  currentDraft,
  nowMs = Date.now(),
}: {
  error: unknown
  submittedPrompt: string
  currentDraft: string
  nowMs?: number
}): StreamFailureResolution {
  const restoredDraft = currentDraft.trim() ? currentDraft : submittedPrompt

  if (error instanceof CompanionStreamError && error.kind === 'rate_limit') {
    const rateLimitState = createRateLimitState(error, nowMs)
    return {
      kind: 'rate_limit',
      restoredDraft,
      clearActiveStream: true,
      rateLimitState,
      liveAnnouncement: rateLimitState.message,
    }
  }

  const errorMessage =
    error instanceof CompanionStreamError
      ? error.message
      : 'Could not complete the response. Please try again.'

  return {
    kind: 'error',
    restoredDraft,
    clearActiveStream: false,
    errorMessage,
    rateLimitState: null,
    liveAnnouncement: 'Response failed.',
  }
}
