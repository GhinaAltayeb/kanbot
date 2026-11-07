import { createElement } from 'react'
import { createBrowserRouter, type RouteObject } from 'react-router'
import { NotFoundPage } from '@/components/NotFoundPage'
import { RouteErrorScreen } from '@/components/ErrorScreen'
import { authRoutes } from '@/features/auth/routes'
import { projectRoutes } from '@/features/projects/routes'
import App from './App'

const routes: RouteObject[] = [
  ...authRoutes,
  ...projectRoutes,
  { path: '*', Component: NotFoundPage },
]

export const router = createBrowserRouter([
  {
    Component: App,
    errorElement: createElement(RouteErrorScreen),
    children: routes,
  },
])
