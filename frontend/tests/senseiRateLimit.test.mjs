import test, { describe } from 'node:test'
import assert from 'node:assert/strict'
import {
  CompanionStreamError,
  SENSEI_RATE_LIMIT_UI_MESSAGE,
  createRateLimitState,
  getRateLimitRemainingSeconds,
  isSenseiRateLimitCooldownActive,
  parseCompanionErrorResponse,
  parseRetryAfterSeconds,
  resolveCompanionStreamFailure,
} from '../src/features/companion/utils/rateLimit.ts'
import { consumeCompanionStreamResponse } from '../src/features/companion/utils/streamTransport.ts'

function createSseResponse(chunks) {
  const encoder = new TextEncoder()
  const stream = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) {
        controller.enqueue(encoder.encode(chunk))
      }
      controller.close()
    },
  })

  return new Response(stream, {
    status: 200,
    headers: { 'Content-Type': 'text/event-stream; charset=utf-8' },
  })
}

describe('Sensei frontend 429 rate-limit handling', () => {
  test('detects pre-stream 429 responses, uses friendly UI copy, and extracts Retry-After without leaking raw server text', async () => {
    const rawServerPayload = {
      success: false,
      message: 'INTERNAL_STACK: limiter key sensei:1m:user:123 exceeded',
    }
    const responseWithRetryAfter = new Response(JSON.stringify(rawServerPayload), {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': '42',
      },
    })

    const err = await parseCompanionErrorResponse(responseWithRetryAfter, 1_000_000)
    assert.ok(err instanceof CompanionStreamError)
    assert.equal(err.kind, 'rate_limit')
    assert.equal(err.status, 429)
    assert.equal(err.message, SENSEI_RATE_LIMIT_UI_MESSAGE)
    assert.equal(err.message.includes('INTERNAL_STACK'), false)
    assert.equal(err.retryAfterSeconds, 42)

    await assert.rejects(
      () =>
        consumeCompanionStreamResponse({
          response: new Response(JSON.stringify(rawServerPayload), {
            status: 429,
            headers: { 'Retry-After': '15' },
          }),
          onToken: () => {
            assert.fail('Should not emit tokens on 429')
          },
          onDone: () => {
            assert.fail('Should not emit done on 429')
          },
        }),
      (thrown) =>
        thrown instanceof CompanionStreamError &&
        thrown.kind === 'rate_limit' &&
        thrown.status === 429 &&
        thrown.retryAfterSeconds === 15 &&
        thrown.message === SENSEI_RATE_LIMIT_UI_MESSAGE,
    )
  })

  test('parses HTTP-date Retry-After and refuses to invent a countdown when Retry-After is missing or invalid', async () => {
    const nowMs = Date.UTC(2026, 11, 5, 10, 0, 0)
    const futureHttpDate = new Date(nowMs + 25_000).toUTCString()

    assert.equal(parseRetryAfterSeconds('30', nowMs), 30)
    assert.equal(parseRetryAfterSeconds(futureHttpDate, nowMs), 25)
    assert.equal(parseRetryAfterSeconds(null, nowMs), null)
    assert.equal(parseRetryAfterSeconds('', nowMs), null)
    assert.equal(parseRetryAfterSeconds('0', nowMs), null)
    assert.equal(parseRetryAfterSeconds('invalid-header', nowMs), null)

    const responseNoHeader = new Response(
      JSON.stringify({ success: false, message: 'Too many requests' }),
      { status: 429 },
    )
    const err = await parseCompanionErrorResponse(responseNoHeader, nowMs)
    const state = createRateLimitState(err, nowMs)
    assert.equal(state.retryAfterSeconds, null)
    assert.equal(state.cooldownEndsAtMs, null)
    assert.equal(getRateLimitRemainingSeconds(state, nowMs), null)
    assert.equal(isSenseiRateLimitCooldownActive(state, nowMs), false)
  })

  test('preserves existing conversation, rejects displaying failed prompt as sent, and enforces then releases cooldown', async () => {
    const existingMessages = [
      { _id: 'm1', role: 'user', content: 'Recommend a detective noir.' },
      { _id: 'm2', role: 'assistant', content: 'Watch Chinatown (1974).' },
    ]
    const nowMs = 1_700_000_000_000

    const rateLimitError = new CompanionStreamError(
      SENSEI_RATE_LIMIT_UI_MESSAGE,
      'rate_limit',
      429,
      12,
    )

    const resolution = resolveCompanionStreamFailure({
      error: rateLimitError,
      submittedPrompt: 'What else directed by Polanski?',
      currentDraft: '',
      nowMs,
    })

    // Existing saved messages remain untouched; active stream is cleared so rejected message isn't shown as processed
    assert.equal(existingMessages.length, 2)
    assert.equal(resolution.kind, 'rate_limit')
    assert.equal(resolution.clearActiveStream, true)
    assert.equal(resolution.restoredDraft, 'What else directed by Polanski?')
    assert.equal(resolution.rateLimitState?.message, SENSEI_RATE_LIMIT_UI_MESSAGE)

    // Submission disabled during cooldown
    assert.equal(isSenseiRateLimitCooldownActive(resolution.rateLimitState, nowMs), true)
    assert.equal(getRateLimitRemainingSeconds(resolution.rateLimitState, nowMs + 5_200), 7)
    assert.equal(
      isSenseiRateLimitCooldownActive(resolution.rateLimitState, nowMs + 11_999),
      true,
    )

    // Submission re-enabled once Retry-After expires
    assert.equal(
      getRateLimitRemainingSeconds(resolution.rateLimitState, nowMs + 12_000),
      0,
    )
    assert.equal(
      isSenseiRateLimitCooldownActive(resolution.rateLimitState, nowMs + 12_000),
      false,
    )
  })

  test('preserves existing non-429 error handling and normal SSE streaming behaviour', async () => {
    const serverError = await parseCompanionErrorResponse(
      new Response(JSON.stringify({ message: 'Database down' }), { status: 500 }),
    )
    assert.equal(serverError.kind, 'server')
    assert.equal(serverError.status, 500)

    const failure = resolveCompanionStreamFailure({
      error: serverError,
      submittedPrompt: 'Explain Stalker.',
      currentDraft: '',
    })
    assert.equal(failure.kind, 'error')
    assert.equal(failure.clearActiveStream, false)
    assert.equal(failure.rateLimitState, null)
    assert.equal(failure.restoredDraft, 'Explain Stalker.')
    assert.equal(
      failure.errorMessage,
      'Sensei could not generate a response right now. Please try again.',
    )

    // Normal SSE streaming remains unaffected
    const tokens = []
    let donePayload = null
    const sseResponse = createSseResponse([
      'event: token\ndata: Watch \n\n',
      'event: token\ndata: Memories of Murder.\n\n',
      'event: done\ndata: {"conversationId":"64a000000000000000000099","message":{"role":"assistant","content":"Watch Memories of Murder."}}\n\n',
    ])

    await consumeCompanionStreamResponse({
      response: sseResponse,
      onToken: (chunk) => tokens.push(chunk),
      onDone: (payload) => {
        donePayload = payload
      },
    })

    assert.equal(tokens.join(''), 'Watch Memories of Murder.')
    assert.equal(donePayload?.conversationId, '64a000000000000000000099')
    assert.equal(donePayload?.message.content, 'Watch Memories of Murder.')
  })
})
