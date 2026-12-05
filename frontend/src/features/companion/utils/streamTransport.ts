import type { CompanionStreamDonePayload } from '../types/companion.types.ts'
import {
  CompanionStreamError,
  parseCompanionErrorResponse,
} from './rateLimit.ts'
import { createSSEParser } from './sseParser.ts'

export function isAbortError(error: unknown): boolean {
  return (
    error instanceof Error &&
    (error.name === 'AbortError' ||
      error.message === 'The user aborted a request.')
  )
}

export function createAbortError(): Error {
  const err = new Error('Generation stopped by user.')
  err.name = 'AbortError'
  return err
}

export interface ConsumeCompanionStreamParams {
  response: Response
  signal?: AbortSignal
  onToken: (chunk: string) => void
  onDone: (payload: CompanionStreamDonePayload) => void
  nowMs?: number
}

export async function consumeCompanionStreamResponse({
  response,
  signal,
  onToken,
  onDone,
  nowMs = Date.now(),
}: ConsumeCompanionStreamParams): Promise<void> {
  if (!response.ok) {
    throw await parseCompanionErrorResponse(response, nowMs)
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
          'Received an incomplete response from Sensei.',
          'interrupted',
        )
      } catch {
        streamEventError = new CompanionStreamError(
          'Received malformed response data from Sensei.',
          'interrupted',
        )
      }
      return
    }

    if (event === 'error') {
      let errMsg = 'Sensei encountered an error while responding.'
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
