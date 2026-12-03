import { Navigate, Outlet, useLocation } from 'react-router'
import {
  AuthLoadingScreen,
  SessionUnavailableScreen,
} from '@/features/auth/components/AuthLoadingScreen'
import { useAuthStore } from '@/features/auth/store/auth.store'

export function ProtectedRoute() {
  const status = useAuthStore((state) => state.status)
  const location = useLocation()

  if (status === 'checking') {
    return <AuthLoadingScreen />
  }

  if (status === 'unavailable') {
    return <SessionUnavailableScreen />
  }

  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  return <Outlet />
}
