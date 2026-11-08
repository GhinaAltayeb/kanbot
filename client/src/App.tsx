import { Suspense } from 'react'
import { Outlet, useLocation } from 'react-router'
import { AppErrorBoundary } from '@/components/AppErrorBoundary'
import { Spinner } from '@/components/Spinner'
import { ToastProvider } from '@/components/Toast'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AuthProvider } from '@/features/auth/components/AuthProvider'

export default function App() {
  const location = useLocation()
  // Use only pathname as the error-boundary reset key. Including search/hash
  // would remount the entire component tree on every filter keystroke because
  // the debounced search writes to the URL — that is the root cause of the
  // backlog flash.
  const resetKey = location.pathname
  return (
    <AppErrorBoundary key={resetKey}>
      <ToastProvider>
        <TooltipProvider delayDuration={300}>
          <AuthProvider>
            <Suspense
              fallback={
                <main className="grid min-h-svh place-items-center bg-background text-foreground">
                  <Spinner label="Loading page" />
                </main>
              }
            >
              <Outlet />
            </Suspense>
          </AuthProvider>
        </TooltipProvider>
      </ToastProvider>
    </AppErrorBoundary>
  )
}
