import { Navigate, Outlet, useLocation } from 'react-router'
import { AuthLoadingScreen } from '@/features/auth/components/AuthLoadingScreen'
import { useAuthStore } from '@/features/auth/store/auth.store'
import {
  extractValidPendingAction,
  resolveSafeRedirectTarget,
} from '@/features/auth/utils/redirect'

export function GuestOnlyRoute() {
  const status = useAuthStore((state) => state.status)
  const location = useLocation()

  if (status === 'checking') {
    return <AuthLoadingScreen />
  }

  if (status === 'authenticated') {
    const pendingAction = extractValidPendingAction(location.state)
    return (
      <Navigate
        to={resolveSafeRedirectTarget(location.state)}
        replace
        state={pendingAction ? { pendingAction } : undefined}
      />
    )
  }

  return <Outlet />
}
