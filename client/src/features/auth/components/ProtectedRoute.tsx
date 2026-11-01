import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuthStore } from '../auth-store'

export function ProtectedRoute() {
  const status = useAuthStore((state) => state.status)
  const sessionExpired = useAuthStore((state) => state.sessionExpired)
  const location = useLocation()

  if (status !== 'authenticated') {
    const redirect = `${location.pathname}${location.search}${location.hash}`
    const params = new URLSearchParams({ redirect })
    if (sessionExpired) {
      params.set('expired', '1')
    }
    return <Navigate to={`/login?${params.toString()}`} replace />
  }

  return <Outlet />
}
