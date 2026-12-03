import type { Location } from 'react-router'

export type PendingMovieActionType = 'favorite' | 'watchlist' | 'review'

export interface PendingMovieAction {
  type: PendingMovieActionType
  tmdbId: number
  title?: string
}

const DUMMY_ORIGIN = 'https://kagora.local'

const AUTH_ROUTE_PATHS = new Set([
  '/login',
  '/register',
  '/forgot-password',
])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isAuthOnlyPathname(pathname: string): boolean {
  const normalized = pathname.toLowerCase().replace(/\/+$/, '') || '/'
  if (AUTH_ROUTE_PATHS.has(normalized)) {
    return true
  }

  return (
    normalized === '/verify-email' ||
    normalized.startsWith('/verify-email/') ||
    normalized === '/reset-password' ||
    normalized.startsWith('/reset-password/')
  )
}

function hasControlCharacters(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i)
    if (code <= 0x1f || code === 0x7f) {
      return true
    }
  }
  return false
}

/**
 * Safely resolve a post-authentication destination from router state,
 * rejecting external URLs, protocol-relative URLs, backslash tricks,
 * malformed paths, and authentication-route redirect loops.
 */
export function resolveSafeRedirectTarget(state: unknown): string {
  if (!isRecord(state) || !('from' in state)) {
    return '/'
  }

  const from = state.from
  let candidatePath = ''

  if (typeof from === 'string') {
    candidatePath = from
  } else if (isRecord(from) && typeof from.pathname === 'string') {
    const loc = from as Partial<Location>
    candidatePath = `${loc.pathname ?? ''}${typeof loc.search === 'string' ? loc.search : ''}${typeof loc.hash === 'string' ? loc.hash : ''}`
  }

  const trimmed = candidatePath.trim()
  if (
    !trimmed.startsWith('/') ||
    trimmed.startsWith('//') ||
    trimmed.includes('\\') ||
    hasControlCharacters(trimmed)
  ) {
    return '/'
  }

  try {
    const parsed = new URL(trimmed, DUMMY_ORIGIN)
    if (parsed.origin !== DUMMY_ORIGIN) {
      return '/'
    }

    if (isAuthOnlyPathname(parsed.pathname)) {
      return '/'
    }

    return `${parsed.pathname}${parsed.search}${parsed.hash}`
  } catch {
    return '/'
  }
}

/**
 * Extract and strictly validate a pending collection action from router state
 * so arbitrary or malformed router state can never execute unintended mutations.
 */
export function extractValidPendingAction(state: unknown): PendingMovieAction | null {
  if (!isRecord(state) || !isRecord(state.pendingAction)) {
    return null
  }

  const raw = state.pendingAction
  const type = raw.type
  const tmdbId = raw.tmdbId

  if (type !== 'favorite' && type !== 'watchlist' && type !== 'review') {
    return null
  }

  if (typeof tmdbId !== 'number' || !Number.isInteger(tmdbId) || tmdbId <= 0) {
    return null
  }

  const rawTitle = typeof raw.title === 'string' ? raw.title.trim() : ''
  const title = rawTitle ? rawTitle.slice(0, 200) : undefined

  return title ? { type, tmdbId, title } : { type, tmdbId }
}
