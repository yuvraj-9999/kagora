import { clearLocalAuthSession } from '@/features/auth/services/session'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { API_BASE_URL, apiClient, performSingleFlightRefresh } from '@/lib/axios'
import {
  OBJECT_ID_REGEX,
  type CompanionConversation,
  type CompanionStreamDonePayload,
} from '@/features/companion/types/companion.types'
import { createSSEParser } from '@/features/companion/utils/sseParser'
import type { ApiResponse } from '@/features/movies/types/movie.types'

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

  constructor(
    message: string,
    kind: CompanionStreamErrorKind,
    status?: number,
  ) {
    super(message)
    this.name = 'CompanionStreamError'
    this.kind = kind
    this.status = status
  }
}

export function isAbortError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === 'AbortError' ||
      error.message === 'The user aborted a request.')
  )
}

function createAbortError(): Error {
  const err = new Error('Generation stopped by user.')
  err.name = 'AbortError'
  return err
}

function isValidConversation(item: unknown): item is CompanionConversation {
  return (
    typeof item === 'object' &&
    item !== null &&
    typeof (item as CompanionConversation)._id === 'string' &&
    typeof (item as CompanionConversation).title === 'string'
  )
}

export async function fetchConversations(): Promise<CompanionConversation[]> {
  const response = await apiClient.get<ApiResponse<CompanionConversation[]>>(
    '/conversations',
    {
      requiresAuth: true,
    },
  )
  const list = Array.isArray(response.data.data) ? response.data.data : []
  return list.filter(isValidConversation)
}

export async function fetchConversationById(
  conversationId: string,
): Promise<CompanionConversation> {
  const response = await apiClient.get<ApiResponse<CompanionConversation>>(
    `/conversations/${conversationId}`,
    {
      requiresAuth: true,
    },
  )
  return response.data.data
}

export async function deleteConversationRequest(
  conversationId: string,
): Promise<string> {
  const response = await apiClient.delete<ApiResponse<unknown>>(
    `/conversations/${conversationId}`,
    {
      requiresAuth: true,
    },
  )
  return response.data.message ?? 'Conversation deleted.'
}

async function parseErrorResponse(response: Response): Promise<CompanionStreamError> {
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

  if (response.status === 429) {
    return new CompanionStreamError(
      serverMessage ||
        'You are sending messages too quickly. Please wait a moment and try again.',
      'rate_limit',
      429,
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
    'Kagora Companion could not generate a response right now. Please try again.',
    'server',
    response.status,
  )
}

export interface StreamCompanionMessageParams {
  message: string
  conversationId?: string | null
  signal?: AbortSignal
  onToken: (chunk: string) => void
  onDone: (payload: CompanionStreamDonePayload) => void
}

export async function streamCompanionMessage({
  message,
  conversationId,
  signal,
  onToken,
  onDone,
}: StreamCompanionMessageParams): Promise<void> {
  const trimmed = message.trim()
  const authSnapshot = useAuthStore.getState()
  const initialSessionVersion = authSnapshot.sessionVersion

  if (authSnapshot.status === 'anonymous') {
    throw new CompanionStreamError(
      'Sign in to continue conversing with Kagora Companion.',
      'auth',
      401,
    )
  }

  const requestBody: { message: string; conversationId?: string } = {
    message: trimmed,
  }
  if (conversationId && OBJECT_ID_REGEX.test(conversationId)) {
    requestBody.conversationId = conversationId
  }

  const openStream = (token: string | null) =>
    fetch(`${API_BASE_URL}/ai`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      credentials: 'include',
      body: JSON.stringify(requestBody),
      signal,
    })

  let response: Response
  try {
    response = await openStream(authSnapshot.accessToken)
  } catch (error) {
    if (isAbortError(error) || signal?.aborted) {
      throw createAbortError()
    }
    throw new CompanionStreamError(
      'Could not reach Kagora Companion. Check your connection and try again.',
      'network',
    )
  }

  if (response.status === 401) {
    if (signal?.aborted) {
      throw createAbortError()
    }

    const stateBeforeRefresh = useAuthStore.getState()
    if (
      stateBeforeRefresh.status === 'anonymous' ||
      stateBeforeRefresh.sessionVersion !== initialSessionVersion
    ) {
      throw new CompanionStreamError(
        'Your session changed or expired. Sign in again to continue.',
        'auth',
        401,
      )
    }

    let nextToken: string
    try {
      nextToken = await performSingleFlightRefresh()
    } catch {
      throw new CompanionStreamError(
        'Your session expired. Sign in again to continue.',
        'auth',
        401,
      )
    }

    const stateAfterRefresh = useAuthStore.getState()
    if (
      signal?.aborted ||
      stateAfterRefresh.status === 'anonymous' ||
      stateAfterRefresh.sessionVersion !== initialSessionVersion
    ) {
      if (signal?.aborted) throw createAbortError()
      throw new CompanionStreamError(
        'Your session changed or expired. Sign in again to continue.',
        'auth',
        401,
      )
    }

    try {
      response = await openStream(nextToken)
    } catch (error) {
      if (isAbortError(error) || signal?.aborted) {
        throw createAbortError()
      }
      throw new CompanionStreamError(
        'Could not reach Kagora Companion. Check your connection and try again.',
        'network',
      )
    }

    if (response.status === 401) {
      await clearLocalAuthSession()
      throw new CompanionStreamError(
        'Your session expired. Sign in again to continue.',
        'auth',
        401,
      )
    }
  }

  if (!response.ok) {
    throw await parseErrorResponse(response)
  }

  if (!response.body) {
    throw new CompanionStreamError(
      'Streaming response body is unavailable.',
      'interrupted',
    )
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder()

  let receivedDone = false
  let donePayload: CompanionStreamDonePayload | null = null
  let streamEventError: CompanionStreamError | null = null

  const parser = createSSEParser(({ event, data }) => {
    if (streamEventError) return

    if (event === 'token') {
      onToken(data)
      return
    }

    if (event === 'done') {
      try {
        const parsed = JSON.parse(data) as {
          conversationId?: unknown
          message?: { role?: unknown; content?: unknown }
        }
        if (
          typeof parsed?.conversationId === 'string' &&
          typeof parsed?.message?.content === 'string'
        ) {
          receivedDone = true
          donePayload = {
            conversationId: parsed.conversationId,
            message: {
              role: 'assistant',
              content: parsed.message.content,
            },
          }
          return
        }
        streamEventError = new CompanionStreamError(
          'Received an incomplete completion event from the Companion.',
          'interrupted',
        )
      } catch {
        streamEventError = new CompanionStreamError(
          'Received malformed completion data from the Companion.',
          'interrupted',
        )
      }
      return
    }

    if (event === 'error') {
      let errMsg = 'Kagora Companion encountered an error while responding.'
      try {
        const parsed = JSON.parse(data) as { message?: unknown }
        if (typeof parsed?.message === 'string' && parsed.message.trim()) {
          errMsg = parsed.message.trim()
        }
      } catch {
        // Keep clean fallback message on malformed error JSON.
      }
      streamEventError = new CompanionStreamError(errMsg, 'stream')
    }
  })

  try {
    while (true) {
      if (signal?.aborted) {
        await reader.cancel().catch(() => {})
        throw createAbortError()
      }

      const { done, value } = await reader.read()

      if (value) {
        parser.feed(decoder.decode(value, { stream: !done }))
      } else if (done) {
        parser.feed(decoder.decode())
      }

      if (streamEventError) {
        await reader.cancel().catch(() => {})
        throw streamEventError
      }

      if (done) {
        parser.flush()
        break
      }
    }
  } catch (error) {
    if (isAbortError(error) || signal?.aborted) {
      throw createAbortError()
    }
    if (error instanceof CompanionStreamError) {
      throw error
    }
    throw new CompanionStreamError(
      'The response stream was interrupted before completing.',
      'interrupted',
    )
  } finally {
    reader.releaseLock()
  }

  if (streamEventError) {
    throw streamEventError
  }

  if (!receivedDone || !donePayload) {
    throw new CompanionStreamError(
      'The response ended before completion was confirmed.',
      'interrupted',
    )
  }

  onDone(donePayload)
}
