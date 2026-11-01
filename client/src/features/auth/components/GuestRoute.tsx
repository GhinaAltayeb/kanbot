import { Navigate, Outlet, useSearchParams } from 'react-router'
import { useAuthStore } from '../auth-store'
import { resolveRedirectTarget } from '../auth-utils'

export function GuestRoute() {
  const status = useAuthStore((state) => state.status)
  const [searchParams] = useSearchParams()

  if (status === 'authenticated') {
    return <Navigate to={resolveRedirectTarget(searchParams.get('redirect'))} replace />
  }

  return <Outlet />
}
