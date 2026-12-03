import axios from 'axios'
import { getCurrentUser, logoutRequest } from '@/features/auth/api/auth.api'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  invalidateInFlightRefresh,
  performSingleFlightRefresh,
} from '@/lib/axios'
import { notify } from '@/lib/notifications'
import { clearPrivateQueries } from '@/lib/queryCleanup'

let activeBootstrapPromise: Promise<void> | null = null
let activeLogoutPromise: Promise<void> | null = null

function isDefinitiveSessionError(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false
  const status = error.response?.status
  return status === 401 || status === 403 || status === 404
}

/**
 * Idempotently restore the user's session on startup via /auth/refresh + /users/me.
 * Uses a shared in-flight promise so React 19 StrictMode mounts issue only one refresh request.
 */
export function restoreSession(options?: { force?: boolean }): Promise<void> {
  const currentState = useAuthStore.getState()

  if (!options?.force && currentState.status === 'authenticated' && currentState.user) {
    return Promise.resolve()
  }

  if (activeBootstrapPromise) {
    return activeBootstrapPromise
  }

  if (options?.force && currentState.status !== 'checking') {
    currentState.setStatus('checking')
  }

  const startVersion = useAuthStore.getState().sessionVersion
  const previousUserId = useAuthStore.getState().user?.id ?? null

  const bootstrapPromise = (async () => {
    try {
      const accessToken = await performSingleFlightRefresh()
      if (useAuthStore.getState().sessionVersion !== startVersion) {
        return
      }

      const user = await getCurrentUser()
      if (useAuthStore.getState().sessionVersion !== startVersion) {
        return
      }

      if (previousUserId && previousUserId !== user.id) {
        await clearPrivateQueries()
      }

      useAuthStore.getState().setSession(user, accessToken)
    } catch (error) {
      const latestState = useAuthStore.getState()
      if (latestState.sessionVersion !== startVersion) {
        return
      }

      if (isDefinitiveSessionError(error)) {
        latestState.clearSession()
        await clearPrivateQueries()
        return
      }

      latestState.setStatus('unavailable')
    } finally {
      activeBootstrapPromise = null
    }
  })()

  activeBootstrapPromise = bootstrapPromise
  return bootstrapPromise
}

/**
 * Drop any in-flight refresh/bootstrap state, clear Zustand session state,
 * and remove private React Query caches without hitting the network.
 */
export async function clearLocalAuthSession(): Promise<void> {
  invalidateInFlightRefresh()
  activeBootstrapPromise = null
  useAuthStore.getState().clearSession()
  await clearPrivateQueries()
}

/**
 * Centralized single-flight logout flow:
 * - Invalidates any pre-logout in-flight refresh responses.
 * - Calls /auth/logout while the current access token is still in memory
 *   (allowing the Axios 401 interceptor to refresh an expired token once if needed).
 * - Always clears local auth state and private React Query caches.
 */
export function logoutSession(): Promise<void> {
  if (activeLogoutPromise) {
    return activeLogoutPromise
  }

  const logoutPromise = (async () => {
    invalidateInFlightRefresh()
    activeBootstrapPromise = null

    let backendLogoutConfirmed = true
    const hasAccessToken = Boolean(useAuthStore.getState().accessToken)

    try {
      if (hasAccessToken) {
        await logoutRequest()
      }
    } catch {
      backendLogoutConfirmed = false
    } finally {
      await clearLocalAuthSession()
    }

    if (backendLogoutConfirmed) {
      notify.success('Signed out of Kagora.')
    } else {
      notify.error('Signed out locally; server session cleanup could not be confirmed.')
    }
  })().finally(() => {
    activeLogoutPromise = null
  })

  activeLogoutPromise = logoutPromise
  return logoutPromise
}
