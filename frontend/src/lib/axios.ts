import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosRequestConfig,
  type InternalAxiosRequestConfig,
} from 'axios'
import { useAuthStore } from '@/features/auth/store/auth.store'
import type {
  AuthApiResponse,
  RefreshAccessTokenData,
} from '@/features/auth/types/auth.types'
import { clearPrivateQueries } from '@/lib/queryCleanup'

declare module 'axios' {
  export interface AxiosRequestConfig {
    requiresAuth?: boolean
    skipAuthRefresh?: boolean
  }

  export interface InternalAxiosRequestConfig {
    requiresAuth?: boolean
    skipAuthRefresh?: boolean
    _retry?: boolean
    _sessionVersion?: number
  }
}

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL ?? '/api/v1'

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
})

const PUBLIC_AUTH_PATHS = new Set([
  'auth/login',
  'auth/register',
  'auth/refresh',
  'auth/verify-email',
  'auth/resend-verification',
  'auth/forgot-password',
  'auth/reset-password',
])

const PROTECTED_PREFIXES = [
  'auth/logout',
  'users',
  'favorites',
  'watchlists',
  'ai',
  'conversations',
] as const

function normalizeApiPath(url?: string): string {
  if (!url) return ''

  let rawPath = url
  if (/^https?:\/\//i.test(rawPath)) {
    try {
      rawPath = new URL(rawPath).pathname
    } catch {
      rawPath = url
    }
  }

  const withoutQuery = rawPath.split('?')[0] ?? ''
  const trimmed = withoutQuery.replace(/^\/+/, '').replace(/\/+$/, '').toLowerCase()
  return trimmed.startsWith('api/v1/') ? trimmed.slice('api/v1/'.length) : trimmed
}

export function isAuthRequiredRequest(config?: AxiosRequestConfig): boolean {
  if (!config) return false
  if (typeof config.requiresAuth === 'boolean') {
    return config.requiresAuth
  }

  const path = normalizeApiPath(config.url)
  if (!path) return false

  if (PUBLIC_AUTH_PATHS.has(path)) {
    return false
  }

  if (
    PROTECTED_PREFIXES.some(
      (prefix) => path === prefix || path.startsWith(`${prefix}/`),
    )
  ) {
    return true
  }

  if (path === 'reviews' || path.startsWith('reviews/')) {
    const method = (config.method ?? 'get').toLowerCase()
    return method !== 'get' && method !== 'head'
  }

  return false
}

function isDefinitiveAuthFailure(error: unknown): boolean {
  if (!axios.isAxiosError(error)) return false
  const status = error.response?.status
  return status === 401 || status === 403
}

let activeRefreshPromise: Promise<string> | null = null
let activeRefreshController: AbortController | null = null
let refreshEpoch = 0

/**
 * Invalidate any currently in-flight refresh promise and abort its client-side
 * HTTP request so its response cannot overwrite authentication state after
 * logout, password reset, or an account transition.
 */
export function invalidateInFlightRefresh(): void {
  refreshEpoch += 1
  activeRefreshPromise = null
  if (activeRefreshController) {
    activeRefreshController.abort()
    activeRefreshController = null
  }
}

/**
 * Coordinate concurrent refresh attempts within the current tab through a
 * single shared /auth/refresh request, guarding against stale session writes.
 */
export function performSingleFlightRefresh(): Promise<string> {
  if (activeRefreshPromise) {
    return activeRefreshPromise
  }

  const capturedEpoch = refreshEpoch
  const capturedVersion = useAuthStore.getState().sessionVersion
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null
  activeRefreshController = controller

  const refreshPromise = apiClient
    .post<AuthApiResponse<RefreshAccessTokenData>>('/auth/refresh', undefined, {
      requiresAuth: false,
      skipAuthRefresh: true,
      signal: controller?.signal,
    })
    .then((response) => {
      const nextToken = response.data?.data?.accessToken
      if (!nextToken) {
        throw new Error('Authentication refresh returned an empty access token')
      }

      const currentState = useAuthStore.getState()
      if (refreshEpoch !== capturedEpoch || currentState.sessionVersion !== capturedVersion) {
        throw new Error('Authentication session changed while refreshing token')
      }

      currentState.setAccessToken(nextToken)
      return nextToken
    })
    .catch((error: unknown) => {
      const currentState = useAuthStore.getState()
      const stillCurrentSession =
        refreshEpoch === capturedEpoch && currentState.sessionVersion === capturedVersion

      if (stillCurrentSession && isDefinitiveAuthFailure(error)) {
        currentState.clearSession()
        void clearPrivateQueries()
      }

      throw error
    })
    .finally(() => {
      if (refreshEpoch === capturedEpoch) {
        activeRefreshPromise = null
        activeRefreshController = null
      }
    })

  activeRefreshPromise = refreshPromise
  return refreshPromise
}

function setAuthorizationHeader(
  config: InternalAxiosRequestConfig,
  token: string,
): void {
  if (!config.headers) {
    config.headers = new AxiosHeaders()
  }
  config.headers.set('Authorization', `Bearer ${token}`)
}

apiClient.interceptors.request.use((config) => {
  if (!isAuthRequiredRequest(config)) {
    return config
  }

  const { accessToken, sessionVersion } = useAuthStore.getState()
  config._sessionVersion = sessionVersion

  if (accessToken) {
    setAuthorizationHeader(config, accessToken)
  }

  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig | undefined

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry ||
      originalRequest.skipAuthRefresh ||
      !isAuthRequiredRequest(originalRequest)
    ) {
      return Promise.reject(error)
    }

    const stateBeforeRefresh = useAuthStore.getState()
    if (
      stateBeforeRefresh.status === 'anonymous' ||
      (originalRequest._sessionVersion !== undefined &&
        originalRequest._sessionVersion !== stateBeforeRefresh.sessionVersion)
    ) {
      return Promise.reject(error)
    }

    originalRequest._retry = true

    try {
      const nextToken = await performSingleFlightRefresh()
      const stateAfterRefresh = useAuthStore.getState()

      if (
        stateAfterRefresh.status === 'anonymous' ||
        (originalRequest._sessionVersion !== undefined &&
          originalRequest._sessionVersion !== stateAfterRefresh.sessionVersion)
      ) {
        return Promise.reject(error)
      }

      setAuthorizationHeader(originalRequest, nextToken)
      return apiClient(originalRequest)
    } catch (refreshError) {
      return Promise.reject(refreshError)
    }
  },
)
