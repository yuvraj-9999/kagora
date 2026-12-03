import { create } from 'zustand'
import type { AuthStatus, AuthUser } from '@/features/auth/types/auth.types'

interface AuthState {
  user: AuthUser | null
  accessToken: string | null
  status: AuthStatus
  sessionVersion: number
  setSession: (user: AuthUser, accessToken: string) => void
  setAccessToken: (accessToken: string | null) => void
  setUser: (user: AuthUser | null) => void
  setStatus: (status: AuthStatus) => void
  clearSession: () => void
}

export const useAuthStore = create<AuthState>()((set) => ({
  user: null,
  accessToken: null,
  status: 'checking',
  sessionVersion: 0,

  setSession: (user, accessToken) =>
    set((state) => ({
      user,
      accessToken,
      status: 'authenticated',
      sessionVersion: state.sessionVersion + 1,
    })),

  setAccessToken: (accessToken) =>
    set((state) => {
      if (accessToken === null && state.status === 'authenticated') {
        return {
          user: null,
          accessToken: null,
          status: 'anonymous',
          sessionVersion: state.sessionVersion + 1,
        }
      }

      return { accessToken }
    }),

  setUser: (user) =>
    set((state) => {
      if (user === null && state.status === 'authenticated') {
        return {
          user: null,
          accessToken: null,
          status: 'anonymous',
          sessionVersion: state.sessionVersion + 1,
        }
      }

      return { user }
    }),

  setStatus: (status) =>
    set((state) => {
      if (status === 'anonymous' || status === 'unavailable') {
        return {
          user: null,
          accessToken: null,
          status,
          sessionVersion: state.sessionVersion + 1,
        }
      }

      if (status === 'authenticated' && (!state.user || !state.accessToken)) {
        return {
          user: null,
          accessToken: null,
          status: 'anonymous',
          sessionVersion: state.sessionVersion + 1,
        }
      }

      return { status }
    }),

  clearSession: () =>
    set((state) => ({
      user: null,
      accessToken: null,
      status: 'anonymous',
      sessionVersion: state.sessionVersion + 1,
    })),
}))
