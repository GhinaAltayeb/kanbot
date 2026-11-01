import { lazyPage } from '@/lib/lazyPage'
import { GuestRoute } from './components/GuestRoute'
import type { RouteObject } from 'react-router'

// Lazy so each page ships in its own chunk.
const LoginPage = lazyPage(
  () => import('./pages/LoginPage'),
  (m) => m.LoginPage,
)
const RegisterPage = lazyPage(
  () => import('./pages/RegisterPage'),
  (m) => m.RegisterPage,
)

/** Full-screen routes, rendered outside the app shell. */
export const authRoutes: RouteObject[] = [
  {
    Component: GuestRoute,
    children: [
      { path: 'login', Component: LoginPage },
      { path: 'register', Component: RegisterPage },
    ],
  },
]
