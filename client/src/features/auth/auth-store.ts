import { create } from 'zustand'
import * as authApi from '@/api/auth'
import type { LoginRequest, RegisterRequest, User } from '@/types/api'
import { AUTH_TOKEN_KEY } from '@/api/client'

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'error'

interface AuthState {
  status: AuthStatus
  sessionExpired: boolean
  token: string | null
  user: User | null
  restoreError: string | null
  setStatus: (status: AuthStatus) => void
  setRestoreError: (message: string | null) => void
  restoreUser: (user: User) => void
  login: (credentials: LoginRequest) => Promise<void>
  register: (details: RegisterRequest) => Promise<void>
  logout: () => void
  expireSession: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  status: localStorage.getItem(AUTH_TOKEN_KEY) ? 'loading' : 'unauthenticated',
  sessionExpired: false,
  token: localStorage.getItem(AUTH_TOKEN_KEY),
  user: null,
  restoreError: null,
  setStatus: (status) => set({ status }),
  setRestoreError: (restoreError) => set({ restoreError }),
  restoreUser: (user) => set({ user, status: 'authenticated', restoreError: null }),
  login: async (credentials) => {
    const response = await authApi.login(credentials)
    localStorage.setItem(AUTH_TOKEN_KEY, response.token)
    set({
      token: response.token,
      user: response.user,
      sessionExpired: false,
      status: 'authenticated',
      restoreError: null,
    })
  },
  register: async (details) => {
    const response = await authApi.register(details)
    localStorage.setItem(AUTH_TOKEN_KEY, response.token)
    set({
      token: response.token,
      user: response.user,
      sessionExpired: false,
      status: 'authenticated',
      restoreError: null,
    })
  },
  logout: () => {
    localStorage.removeItem(AUTH_TOKEN_KEY)
    set({
      token: null,
      user: null,
      sessionExpired: false,
      status: 'unauthenticated',
      restoreError: null,
    })
  },
  expireSession: () => {
    localStorage.removeItem(AUTH_TOKEN_KEY)
    set({
      token: null,
      user: null,
      sessionExpired: true,
      status: 'unauthenticated',
      restoreError: null,
    })
  },
}))
