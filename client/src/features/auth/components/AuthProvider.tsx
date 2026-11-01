import { useCallback, useEffect, useRef, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router'
import { ApiError, AUTH_TOKEN_KEY, setUnauthorizedHandler } from '@/api/client'
import * as authApi from '@/api/auth'
import { Button } from '@/components/ui/button'
import { Spinner } from '@/components/Spinner'
import { useAuthStore } from '../auth-store'

export function AuthProvider({ children }: { children: ReactNode }) {
  const status = useAuthStore((state) => state.status)
  const restoreError = useAuthStore((state) => state.restoreError)
  const initialToken = useRef(useAuthStore.getState().token)
  const queryClient = useQueryClient()
  const location = useLocation()
  const navigate = useNavigate()

  const restoreSession = useCallback(async () => {
    const savedToken = localStorage.getItem(AUTH_TOKEN_KEY)

    if (!savedToken) {
      useAuthStore.getState().logout()
      return
    }

    const store = useAuthStore.getState()
    store.setStatus('loading')
    store.setRestoreError(null)
    try {
      const response = await authApi.me()
      useAuthStore.getState().restoreUser(response.user)
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        return
      }

      useAuthStore
        .getState()
        .setRestoreError(
          error instanceof Error ? error.message : 'Unable to restore your session.',
        )
      useAuthStore.getState().setStatus('error')
    }
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      if (!localStorage.getItem(AUTH_TOKEN_KEY)) {
        return
      }

      const redirectTo = `${location.pathname}${location.search}${location.hash}`
      useAuthStore.getState().expireSession()
      queryClient.clear()
      const params = new URLSearchParams({
        redirect: redirectTo,
        expired: '1',
      })
      navigate(`/login?${params.toString()}`, { replace: true })
    })

    return () => setUnauthorizedHandler(null)
  }, [location.hash, location.pathname, location.search, navigate, queryClient])

  useEffect(() => {
    if (!initialToken.current) {
      return
    }

    let active = true
    authApi
      .me()
      .then((response) => {
        if (active) {
          useAuthStore.getState().restoreUser(response.user)
        }
      })
      .catch((error: unknown) => {
        if (!active || (error instanceof ApiError && error.status === 401)) {
          return
        }

        useAuthStore
          .getState()
          .setRestoreError(
            error instanceof Error ? error.message : 'Unable to restore your session.',
          )
        useAuthStore.getState().setStatus('error')
      })

    return () => {
      active = false
    }
  }, [])

  if (status === 'loading') {
    return (
      <main className="grid min-h-svh place-items-center bg-background text-foreground">
        <Spinner label="Restoring your session" />
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main className="grid min-h-svh place-items-center bg-background px-6 text-foreground">
        <section className="w-full max-w-md space-y-4 rounded-xl border border-border bg-card p-6 text-center">
          <h1 className="text-xl font-semibold">Could not restore your session</h1>
          <p role="alert" className="text-sm text-muted-foreground">
            {restoreError}
          </p>
          <Button type="button" onClick={() => void restoreSession()}>
            Try again
          </Button>
        </section>
      </main>
    )
  }

  return children
}
