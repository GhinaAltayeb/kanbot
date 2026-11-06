import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { CircleCheck, CircleX } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ToastContext, type ToastInput } from './toast-context'

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastInput | null>(null)
  const timeout = useRef<number | null>(null)

  const showToast = useCallback((nextToast: ToastInput) => {
    if (timeout.current !== null) {
      window.clearTimeout(timeout.current)
    }
    setToast(nextToast)
    timeout.current = window.setTimeout(() => setToast(null), 4000)
  }, [])

  useEffect(
    () => () => {
      if (timeout.current !== null) {
        window.clearTimeout(timeout.current)
      }
    },
    [],
  )

  return (
    <ToastContext.Provider value={showToast}>
      {children}
      {toast ? (
        <div
          role={toast.tone === 'error' ? 'alert' : 'status'}
          aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
          className={cn(
            'fixed bottom-4 right-4 z-[100] flex max-w-sm items-center gap-2 rounded-lg border bg-card px-4 py-3 text-sm text-card-foreground shadow-lg duration-200 animate-in fade-in-0 slide-in-from-bottom-2 motion-reduce:animate-none',
            toast.tone === 'error' ? 'border-destructive' : 'border-success',
          )}
        >
          {toast.tone === 'error' ? (
            <CircleX aria-hidden="true" className="size-4 text-destructive" />
          ) : (
            <CircleCheck aria-hidden="true" className="size-4 text-success" />
          )}
          {toast.message}
        </div>
      ) : null}
    </ToastContext.Provider>
  )
}
