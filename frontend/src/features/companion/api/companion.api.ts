import { clearLocalAuthSession } from '@/features/auth/services/session'
import { useAuthStore } from '@/features/auth/store/auth.store'
import { API_BASE_URL, apiClient, performSingleFlightRefresh } from '@/lib/axios'
import {
  OBJECT_ID_REGEX,
  type CompanionConversation,
  type CompanionStreamDonePayload,
} from '@/features/companion/types/companion.types'
import {
  CompanionStreamError,
  type CompanionStreamErrorKind,
} from '@/features/companion/utils/rateLimit'
import {
  consumeCompanionStreamResponse,
  createAbortError,
  isAbortError,
} from '@/features/companion/utils/streamTransport'
import type { ApiResponse } from '@/features/movies/types/movie.types'

export { CompanionStreamError, isAbortError, type CompanionStreamErrorKind }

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
      'Sign in to continue talking with Sensei.',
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
      'Could not reach Sensei. Check your connection and try again.',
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
        'Could not reach Sensei. Check your connection and try again.',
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

  await consumeCompanionStreamResponse({
    response,
    signal,
    onToken,
    onDone,
  })
}
