import { createContext, useContext } from 'react'

export type ToastInput = { message: string; tone?: 'success' | 'error' }

export const ToastContext = createContext<((toast: ToastInput) => void) | null>(null)

export function useToast() {
  const showToast = useContext(ToastContext)
  if (!showToast) {
    throw new Error('useToast must be used within ToastProvider')
  }
  return showToast
}
